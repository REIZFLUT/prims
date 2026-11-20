<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ValidatesProductAttributeValues;
use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

/**
 * Varianten eines Produkts.
 *
 * Die Werte einer Variante decken beides ab: Überschreibungen der geerbten
 * `applies_to = product`-Attribute und die direkten Werte reiner
 * Variantenattribute (`applies_to = variant`). Ein leerer Wert löscht die Zeile
 * und stellt damit den geerbten Produktwert wieder her.
 *
 * Rümpfe werden von der Karte „Fach-Backend" implementiert; Signaturen und
 * Parameter-Namen sind eingefroren (scopeBindings an der Route hängt daran).
 */
class ProductVariantController extends Controller
{
    use ValidatesProductAttributeValues;

    /**
     * Variante anlegen.
     */
    public function store(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:255'],
        ]);

        $variant = $product->variants()->create([
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
            'sort_order' => ($product->variants()->max('sort_order') ?? -1) + 1,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Variant :name created.', ['name' => $variant->name]),
        ]);

        return back();
    }

    /**
     * Variante umbenennen.
     */
    public function update(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:255'],
        ]);

        $variant->update([
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Variant :name saved.', ['name' => $variant->name]),
        ]);

        return back();
    }

    /**
     * Variante löschen.
     */
    public function destroy(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        $name = $variant->name;

        $variant->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Variant :name deleted.', ['name' => $name]),
        ]);

        return back();
    }

    /**
     * Die eigenen Werte der Variante speichern (Überschreibungen und
     * Variantenattribute).
     */
    public function updateAttributes(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        $validated = $request->validate([
            'attributes' => ['present', 'array'],
            'attributes.*.attribute_id' => ['required', 'integer'],
            'attributes.*.value' => ['nullable'],
        ]);

        // Beide Reichweiten sind hier zulässig: Überschreibungen geerbter
        // Produktattribute und reine Variantenattribute. Attribute anderer
        // Basistypen werden still ignoriert.
        $attributes = $this->typeAttributes($product);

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

        DB::transaction(function () use ($variant, $writes) {
            foreach ($writes as [$attribute, $value]) {
                if ($this->isEmptyAttributeValue($value)) {
                    // Leerer Wert löscht die Überschreibung — der Produktwert gilt
                    // wieder (bei reinen Variantenattributen bleibt das Feld leer).
                    $variant->attributeValues()->where('attribute_id', $attribute->id)->delete();

                    continue;
                }

                $variant->attributeValues()->updateOrCreate(
                    ['attribute_id' => $attribute->id],
                    ['value' => $value],
                );
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Variant :name saved.', ['name' => $variant->name]),
        ]);

        return back();
    }
}
