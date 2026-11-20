<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ValidatesProductAttributeValues;
use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductAttributeValue;
use App\Models\ProductType;
use App\Models\ProductVariant;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Produkte: Liste und Produktmaske.
 *
 * GLOBALE Stammdaten — anders als in ArchStudio (ProductController dort) hängt
 * nichts an einem Projekt. Welche Reiter und Attribute die Maske zeigt, folgt
 * aus dem Basistyp des Produkts (product_type_attribute / _group).
 *
 * Rümpfe werden von der Karte „Fach-Backend" implementiert; die Signaturen und
 * Parameter-Namen sind eingefroren (Route-Model-Binding und die generierten
 * Wayfinder-Actions hängen daran). Vertrag: docs/plan-produkte.md.
 */
class ProductController extends Controller
{
    use ValidatesProductAttributeValues;

    /**
     * Liste aller Produkte mit Typ-Filter.
     */
    public function index(Request $request): Response
    {
        $typeId = $request->filled('product_type_id') ? $request->integer('product_type_id') : null;

        $products = Product::query()
            ->with('type:id,key,label')
            ->withCount('variants')
            ->when($typeId !== null, fn ($query) => $query->where('product_type_id', $typeId))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'product_type_id' => $product->product_type_id,
                'name' => $product->name,
                'sku' => $product->sku,
                'description' => $product->description,
                'sort_order' => $product->sort_order,
                'variants_count' => $product->variants_count,
                'type' => $product->type?->only(['id', 'key', 'label']),
            ]);

        return Inertia::render('products/index', [
            'products' => $products,
            'productTypes' => ProductType::query()
                ->orderBy('sort_order')
                ->orderBy('label')
                ->get(['id', 'key', 'label']),
        ]);
    }

    /**
     * Produkt anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_type_id' => ['required', 'integer', 'exists:product_types,id'],
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $product = Product::create([
            'product_type_id' => $validated['product_type_id'],
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
            'description' => $validated['description'] ?? null,
            'sort_order' => (Product::query()->max('sort_order') ?? -1) + 1,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product :name created.', ['name' => $product->name]),
        ]);

        return to_route('products.show', $product);
    }

    /**
     * Produktmaske: Attributraster und Varianten des Produkts.
     */
    public function show(Request $request, Product $product): Response
    {
        $product->load(['type', 'attributeValues', 'variants.attributeValues']);

        // Die Varianten erben vom geladenen Produkt — die Relation einmal setzen
        // statt sie je Variante neu abzufragen (resolvedAttributeValues nutzt sie).
        $product->variants->each(fn (ProductVariant $variant) => $variant->setRelation('product', $product));

        $attributes = $this->typeAttributes($product);

        $attributeValues = [];

        foreach ($product->attributeValues as $value) {
            /** @var ProductAttributeValue $value */
            if ($attributes->has((int) $value->attribute_id)) {
                $attributeValues[(int) $value->attribute_id] = $value->value;
            }
        }

        $variants = $product->variants
            ->map(fn (ProductVariant $variant) => [
                'id' => $variant->id,
                'product_id' => $variant->product_id,
                'name' => $variant->name,
                'sku' => $variant->sku,
                'sort_order' => $variant->sort_order,
                'resolved_attribute_values' => $this->resolvedAttributeValues($variant, $attributes),
            ])
            ->values();

        return Inertia::render('products/show', [
            'product' => [
                'id' => $product->id,
                'product_type_id' => $product->product_type_id,
                'name' => $product->name,
                'sku' => $product->sku,
                'description' => $product->description,
                'sort_order' => $product->sort_order,
                'type' => $product->type?->only(['id', 'key', 'label']),
            ],
            'attributeGroups' => $product->type->groups()
                ->orderBy('product_attribute_groups.sort_order')
                ->orderBy('product_attribute_groups.label')
                ->get()
                ->map(fn (ProductAttributeGroup $group) => [
                    'id' => $group->id,
                    'key' => $group->key,
                    'label' => $group->label,
                    'sort_order' => $group->sort_order,
                ])
                ->values(),
            'attributes' => $attributes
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
                ])
                ->values(),
            'attributeValues' => $attributeValues,
            'variants' => $variants,
            'attributeTypes' => ProductAttribute::getTypes(),
            // Für „Produkt bearbeiten“ in der Maske (Basistyp wechseln).
            'productTypes' => ProductType::query()
                ->orderBy('sort_order')
                ->orderBy('label')
                ->get(['id', 'key', 'label']),
        ]);
    }

    /**
     * Produktkopfdaten (Name, SKU, Beschreibung, Basistyp) speichern.
     */
    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'product_type_id' => ['required', 'integer', 'exists:product_types,id'],
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        // Ein Typwechsel löscht keine Werte: was der neue Typ nicht zeigt, bleibt
        // gespeichert und erscheint wieder, sobald er es wieder führt.
        $product->update([
            'product_type_id' => $validated['product_type_id'],
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
            'description' => $validated['description'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product :name saved.', ['name' => $product->name]),
        ]);

        return back();
    }

    /**
     * Produkt löschen (Varianten und Werte gehen mit).
     */
    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $name = $product->name;

        $product->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product :name deleted.', ['name' => $name]),
        ]);

        return to_route('products.index');
    }

    /**
     * Die Attributwerte des Basisprodukts als Ganzes speichern.
     */
    public function updateAttributes(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'attributes' => ['present', 'array'],
            'attributes.*.attribute_id' => ['required', 'integer'],
            'attributes.*.value' => ['nullable'],
        ]);

        // Fremde Attribute (anderer Typ) und reine Variantenattribute haben am
        // Basisprodukt keinen Wert — sie werden still ignoriert, nicht abgelehnt.
        $attributes = $this->typeAttributes($product, 'product');

        /** @var list<array{0: ProductAttribute, 1: mixed}> $writes */
        $writes = [];

        foreach ($validated['attributes'] as $row) {
            $attribute = $attributes->get((int) $row['attribute_id']);

            if ($attribute === null) {
                continue;
            }

            $value = $row['value'] ?? null;

            if (! $this->isEmptyAttributeValue($value)) {
                // Erst alle Werte prüfen, dann schreiben: ein Fehler in der Mitte
                // darf keinen halb gespeicherten Satz hinterlassen.
                $this->validateAttributeValue($attribute, $value);
            }

            $writes[] = [$attribute, $value];
        }

        DB::transaction(function () use ($product, $writes) {
            foreach ($writes as [$attribute, $value]) {
                if ($this->isEmptyAttributeValue($value)) {
                    // Leerer Wert löscht die Zeile — sie ist der gespeicherte Wert.
                    $product->attributeValues()->where('attribute_id', $attribute->id)->delete();

                    continue;
                }

                $product->attributeValues()->updateOrCreate(
                    ['attribute_id' => $attribute->id],
                    ['value' => $value],
                );
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Product :name saved.', ['name' => $product->name]),
        ]);

        return back();
    }

    /**
     * Die wirksamen Werte einer Variante, beschränkt auf die Attribute des
     * Basistyps — in der Reihenfolge der Maske.
     *
     * @param  Collection<int, ProductAttribute>  $attributes
     * @return array<int, array{value: mixed, inherited: bool}>
     */
    private function resolvedAttributeValues(ProductVariant $variant, Collection $attributes): array
    {
        $resolved = $variant->resolvedAttributeValues();
        $values = [];

        foreach ($attributes as $id => $attribute) {
            $entry = $resolved[$id] ?? null;

            // Reine Variantenattribute erben nichts. Ein Produktwert, der noch
            // von früher stammt (Reichweite später auf `variant` geändert),
            // darf nicht als Wert der Variante erscheinen.
            if ($entry === null || ($entry['inherited'] && $attribute->applies_to !== 'product')) {
                continue;
            }

            $values[$id] = $entry;
        }

        return $values;
    }
}
