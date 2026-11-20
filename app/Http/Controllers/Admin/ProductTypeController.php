<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Produkt-Basistypen samt Zuordnung von Gruppen und Attributen.
 *
 * In ArchStudio liegen die globalen Definitionsrouten hinter der
 * Admin-Middleware; hier hängen sie am Bereich `product_definitions`, damit sich
 * eine Rolle ohne Definitionsrechte bauen lässt.
 *
 * Vertrag: docs/plan-produkte.md.
 */
class ProductTypeController extends Controller
{
    /**
     * Basistypen mit ihrer Zuordnung (Gruppen und Attribute).
     */
    public function index(): Response
    {
        $types = ProductType::query()
            ->with(['groups', 'attributes'])
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('label')
            ->get()
            ->map(fn (ProductType $type) => [
                'id' => $type->id,
                'key' => $type->key,
                'label' => $type->label,
                'description' => $type->description,
                'sort_order' => $type->sort_order,
                'products_count' => $type->products_count,
                'group_ids' => $type->groups->modelKeys(),
                'attribute_ids' => $type->attributes->modelKeys(),
            ]);

        return Inertia::render('admin/product-types/index', [
            'types' => $types,
            'groups' => ProductAttributeGroup::query()
                ->orderBy('sort_order')
                ->orderBy('label')
                ->get(['id', 'key', 'label', 'sort_order']),
            'attributes' => ProductAttribute::query()
                ->orderBy('sort_order')
                ->orderBy('label')
                ->get(['id', 'group_id', 'key', 'label', 'type', 'applies_to', 'sort_order']),
        ]);
    }

    /**
     * Basistyp anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules());

        $validated['sort_order'] ??= (ProductType::query()->max('sort_order') ?? -1) + 1;

        $type = ProductType::query()->create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product type :name created.', ['name' => $type->label]),
        ]);

        return to_route('admin.product-types.index');
    }

    /**
     * Basistyp bearbeiten.
     */
    public function update(Request $request, ProductType $type): RedirectResponse
    {
        // Ohne Angabe bleibt die Reihenfolge, wie sie ist (die Spalte ist NOT NULL).
        $type->update(array_filter(
            $request->validate($this->rules($type)),
            fn (mixed $value, string $field): bool => $field !== 'sort_order' || $value !== null,
            ARRAY_FILTER_USE_BOTH,
        ));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product type :name saved.', ['name' => $type->label]),
        ]);

        return to_route('admin.product-types.index');
    }

    /**
     * Basistyp löschen — nur solange kein Produkt ihn verwendet.
     */
    public function destroy(Request $request, ProductType $type): RedirectResponse
    {
        $count = $type->products()->count();

        if ($count > 0) {
            throw ValidationException::withMessages([
                'product_type' => trans_choice(
                    'The product type is still used by :count product.|The product type is still used by :count products.',
                    $count,
                    ['count' => $count],
                ),
            ]);
        }

        $label = $type->label;
        $type->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product type :name deleted.', ['name' => $label]),
        ]);

        return to_route('admin.product-types.index');
    }

    /**
     * Das definierte Set des Typs ersetzen: Gruppen und die darin einzeln
     * gewählten Attribute.
     */
    public function updateAssignments(Request $request, ProductType $type): RedirectResponse
    {
        $validated = $request->validate([
            'group_ids' => ['present', 'array'],
            'group_ids.*' => ['integer', Rule::exists('product_attribute_groups', 'id')],
            'attribute_ids' => ['present', 'array'],
            'attribute_ids.*' => ['integer', Rule::exists('product_attributes', 'id')],
        ]);

        $groupIds = array_map('intval', $validated['group_ids']);
        $attributeIds = array_map('intval', $validated['attribute_ids']);

        // Ein Attribut gehört nur dann zu diesem Typ, wenn seine Gruppe ebenfalls
        // dazugehört; Attribute ohne Gruppe sind direkt zuordenbar.
        $kept = array_map('intval', ProductAttribute::query()
            ->whereIn('id', $attributeIds)
            ->where(fn ($query) => $query->whereNull('group_id')->orWhereIn('group_id', $groupIds))
            ->pluck('id')
            ->all());

        $removed = count(array_diff($attributeIds, $kept));

        DB::transaction(function () use ($type, $groupIds, $kept): void {
            $type->groups()->sync($groupIds);
            $type->attributes()->sync($kept);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $this->savedMessage($removed),
        ]);

        return to_route('admin.product-types.index');
    }

    /**
     * Die Meldung nach dem Speichern der Zuordnungen; still entfernte
     * Zuordnungen werden mitgezählt (docs/plan-produkte.md).
     */
    private function savedMessage(int $removed): string
    {
        $message = __('Assignments saved.');

        if ($removed > 0) {
            $message .= ' '.__('Type assignments removed: :count', ['count' => $removed]);
        }

        return $message;
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(?ProductType $type = null): array
    {
        return [
            'key' => ['required', 'string', 'max:255', 'regex:/^[a-z0-9_]+$/', Rule::unique('product_types', 'key')->ignore($type)],
            'label' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
