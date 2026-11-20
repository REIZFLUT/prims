<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductAttributeValue;
use App\Models\ProductVariantAttributeValue;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Globale Attributdefinitionen inklusive Reihenfolge.
 *
 * `options` wird nur bei `select`, `multiselect` und `table` gespeichert, sonst
 * auf `null` gesetzt; bei `table` sind die Spalten Pflicht. Ändert sich die
 * Gruppe eines Attributs, fallen Zuordnungen zu Typen weg, die die neue Gruppe
 * nicht führen — gezählt und gemeldet wie beim Setzen der Zuordnungen.
 *
 * Vertrag: docs/plan-produkte.md.
 */
class ProductAttributeController extends Controller
{
    /**
     * Gruppen und Attribute für die Definitionsseite.
     */
    public function index(): Response
    {
        return Inertia::render('admin/product-attributes/index', [
            'groups' => ProductAttributeGroup::query()
                ->orderBy('sort_order')
                ->orderBy('label')
                ->get(['id', 'key', 'label', 'sort_order']),
            'attributes' => ProductAttribute::query()
                ->orderBy('sort_order')
                ->orderBy('label')
                ->get()
                ->map(fn (ProductAttribute $attribute) => [
                    'id' => $attribute->id,
                    'group_id' => $attribute->group_id,
                    'key' => $attribute->key,
                    'label' => $attribute->label,
                    'description' => $attribute->description,
                    'type' => $attribute->type,
                    'options' => $attribute->options,
                    'unit' => $attribute->unit,
                    'applies_to' => $attribute->applies_to,
                    'sort_order' => $attribute->sort_order,
                ]),
            'attributeTypes' => ProductAttribute::getTypes(),
            'columnTypes' => ProductAttribute::getColumnTypes(),
            'appliesTo' => ProductAttribute::getAppliesTo(),
        ]);
    }

    /**
     * Attribut anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $this->attributeData($request);

        $validated['sort_order'] ??= (ProductAttribute::query()->max('sort_order') ?? -1) + 1;

        $attribute = ProductAttribute::query()->create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Attribute :name created.', ['name' => $attribute->label]),
        ]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Attribut bearbeiten.
     */
    public function update(Request $request, ProductAttribute $attribute): RedirectResponse
    {
        $data = $this->attributeData($request, $attribute);

        $this->ensureTypeChangeIsSafe($attribute, $data['type']);

        if ($data['sort_order'] === null) {
            unset($data['sort_order']);
        }

        $attribute->update($data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $this->savedMessage($attribute->label, $this->pruneAssignments($attribute)),
        ]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Attribut löschen — nur solange keine Werte daran hängen.
     */
    public function destroy(Request $request, ProductAttribute $attribute): RedirectResponse
    {
        $count = $this->productsUsing($attribute);

        if ($count > 0) {
            throw ValidationException::withMessages([
                'attribute' => trans_choice(
                    'The attribute is still used by :count product.|The attribute is still used by :count products.',
                    $count,
                    ['count' => $count],
                ),
            ]);
        }

        $label = $attribute->label;
        $attribute->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Attribute :name deleted.', ['name' => $label]),
        ]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Reihenfolge der Attribute speichern.
     */
    public function reorder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'attributes' => ['present', 'array'],
            'attributes.*.id' => ['required', 'integer', Rule::exists('product_attributes', 'id')],
            'attributes.*.sort_order' => ['required', 'integer'],
        ]);

        DB::transaction(function () use ($validated): void {
            foreach ($validated['attributes'] as $order) {
                ProductAttribute::query()
                    ->whereKey($order['id'])
                    ->update(['sort_order' => $order['sort_order']]);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Order updated.')]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Die Meldung nach dem Speichern; still weggefallene Zuordnungen zu
     * Basistypen werden mitgezählt (docs/plan-produkte.md).
     */
    private function savedMessage(string $label, int $removed): string
    {
        $message = __('Attribute :name saved.', ['name' => $label]);

        if ($removed > 0) {
            $message .= ' '.__('Type assignments removed: :count', ['count' => $removed]);
        }

        return $message;
    }

    /**
     * Zuordnungen zu Typen entfernen, die die (neue) Gruppe des Attributs nicht
     * führen. Ohne Gruppe bleibt jede Zuordnung bestehen — das Attribut erscheint
     * dann im Reiter „Allgemein".
     */
    private function pruneAssignments(ProductAttribute $attribute): int
    {
        if ($attribute->group_id === null) {
            return 0;
        }

        $typeIds = DB::table('product_type_attribute_group')
            ->where('group_id', $attribute->group_id)
            ->pluck('product_type_id')
            ->all();

        return DB::table('product_type_attribute')
            ->where('attribute_id', $attribute->id)
            ->whereNotIn('product_type_id', $typeIds)
            ->delete();
    }

    /**
     * Ein Typwechsel würde gespeicherte Werte ungültig machen (aus Text wird
     * keine Tabelle). Solange Werte daran hängen, bleibt der Typ deshalb, wie er
     * ist; nur Text und Langtext lassen sich gefahrlos tauschen.
     *
     * @throws ValidationException
     */
    private function ensureTypeChangeIsSafe(ProductAttribute $attribute, string $type): void
    {
        $interchangeable = ['text', 'textarea'];

        if ($type === $attribute->type
            || (in_array($type, $interchangeable, true) && in_array($attribute->type, $interchangeable, true))) {
            return;
        }

        $count = $this->productsUsing($attribute);

        if ($count > 0) {
            throw ValidationException::withMessages([
                'type' => trans_choice(
                    'The type cannot be changed while :count product has values for this attribute.|The type cannot be changed while :count products have values for this attribute.',
                    $count,
                    ['count' => $count],
                ),
            ]);
        }
    }

    /**
     * Zahl der Produkte, die einen Wert dieses Attributs tragen — am Produkt
     * selbst oder an einer seiner Varianten.
     */
    private function productsUsing(ProductAttribute $attribute): int
    {
        $productIds = ProductAttributeValue::query()
            ->where('attribute_id', $attribute->id)
            ->pluck('product_id')
            ->merge(
                ProductVariantAttributeValue::query()
                    ->join('product_variants', 'product_variants.id', '=', 'product_variant_attribute_values.variant_id')
                    ->where('attribute_id', $attribute->id)
                    ->pluck('product_variants.product_id'),
            );

        return $productIds->unique()->count();
    }

    /**
     * Validierte Attributdaten samt normalisiertem `options`.
     *
     * @return array<string, mixed>
     */
    private function attributeData(Request $request, ?ProductAttribute $attribute = null): array
    {
        $validated = $request->validate($this->rules($request, $attribute));

        $validated['sort_order'] ??= null;

        // Nur Auswahl- und Tabellenattribute tragen Optionen.
        $validated['options'] ??= null;

        if ($validated['type'] === 'table') {
            // Eine Spalte behält ihre Auswahlliste nur, wenn sie selbst eine ist.
            $validated['options']['columns'] = array_map(function (array $column): array {
                if (! in_array($column['type'], ['select', 'multiselect'], true)) {
                    unset($column['options']);
                }

                return $column;
            }, $validated['options']['columns']);
        } elseif (! in_array($validated['type'], ['select', 'multiselect'], true)) {
            $validated['options'] = null;
        }

        return $validated;
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(Request $request, ?ProductAttribute $attribute = null): array
    {
        $columnTypes = implode(',', array_keys(ProductAttribute::getColumnTypes()));

        $rules = [
            'key' => ['required', 'string', 'max:255', 'regex:/^[a-z0-9_]+$/', Rule::unique('product_attributes', 'key')->ignore($attribute)],
            'label' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'type' => ['required', 'string', 'in:'.implode(',', array_keys(ProductAttribute::getTypes()))],
            'group_id' => ['nullable', 'integer', Rule::exists('product_attribute_groups', 'id')],
            'unit' => ['nullable', 'string', 'max:50'],
            'applies_to' => ['required', 'string', 'in:'.implode(',', array_keys(ProductAttribute::getAppliesTo()))],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];

        if ($request->input('type') === 'table') {
            $rules['options'] = ['required', 'array'];
            $rules['options.columns'] = ['required', 'array', 'min:1'];
            $rules['options.columns.*.key'] = ['required', 'string', 'max:255', 'regex:/^[a-z0-9_]+$/', 'distinct'];
            $rules['options.columns.*.label'] = ['required', 'string', 'max:255'];
            $rules['options.columns.*.type'] = ['required', 'string', 'in:'.$columnTypes];
            $rules['options.columns.*.unit'] = ['nullable', 'string', 'max:50'];
            $rules['options.columns.*.options'] = ['nullable', 'array'];
            $rules['options.columns.*.options.*'] = ['string', 'max:255', 'distinct'];
        } elseif (in_array($request->input('type'), ['select', 'multiselect'], true)) {
            $rules['options'] = ['nullable', 'array', 'list'];
            $rules['options.*'] = ['string', 'max:255', 'distinct'];
        } else {
            $rules['options'] = ['nullable'];
        }

        return $rules;
    }
}
