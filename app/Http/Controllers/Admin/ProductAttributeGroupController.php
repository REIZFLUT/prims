<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * Attributgruppen — die Reiter der Produktmaske.
 *
 * Eine Gruppe ist jederzeit löschbar: ihre Attribute bleiben bestehen und
 * rutschen nach „Allgemein" (`group_id = null`), ihre Zuordnungen zu Basistypen
 * ebenfalls — gruppenlose Attribute sind direkt zuordenbar.
 *
 * Vertrag: docs/plan-produkte.md.
 */
class ProductAttributeGroupController extends Controller
{
    /**
     * Attributgruppe anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules());

        $validated['sort_order'] ??= (ProductAttributeGroup::query()->max('sort_order') ?? -1) + 1;

        $group = ProductAttributeGroup::query()->create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Attribute group :name created.', ['name' => $group->label]),
        ]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Attributgruppe bearbeiten.
     */
    public function update(Request $request, ProductAttributeGroup $group): RedirectResponse
    {
        // Ohne Angabe bleibt die Reihenfolge, wie sie ist (die Spalte ist NOT NULL).
        $group->update(array_filter(
            $request->validate($this->rules($group)),
            fn (mixed $value, string $field): bool => $field !== 'sort_order' || $value !== null,
            ARRAY_FILTER_USE_BOTH,
        ));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Attribute group :name saved.', ['name' => $group->label]),
        ]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Attributgruppe löschen — ihre Attribute rutschen nach „Allgemein".
     */
    public function destroy(Request $request, ProductAttributeGroup $group): RedirectResponse
    {
        $label = $group->label;

        DB::transaction(function () use ($group): void {
            // Bewusst über eine eigene Abfrage statt über die sortierte Relation:
            // UPDATE mit ORDER BY kennt SQLite nicht.
            ProductAttribute::query()
                ->where('group_id', $group->id)
                ->update(['group_id' => null]);

            $group->delete();
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Attribute group :name deleted.', ['name' => $label]),
        ]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * Reihenfolge der Attributgruppen speichern.
     */
    public function reorder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'groups' => ['present', 'array'],
            'groups.*.id' => ['required', 'integer', Rule::exists('product_attribute_groups', 'id')],
            'groups.*.sort_order' => ['required', 'integer'],
        ]);

        DB::transaction(function () use ($validated): void {
            foreach ($validated['groups'] as $order) {
                ProductAttributeGroup::query()
                    ->whereKey($order['id'])
                    ->update(['sort_order' => $order['sort_order']]);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Order updated.')]);

        return to_route('admin.product-attributes.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(?ProductAttributeGroup $group = null): array
    {
        return [
            'key' => ['required', 'string', 'max:255', 'regex:/^[a-z0-9_]+$/', Rule::unique('product_attribute_groups', 'key')->ignore($group)],
            'label' => ['required', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
