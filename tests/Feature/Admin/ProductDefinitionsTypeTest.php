<?php

namespace Tests\Feature\Admin;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Basistypen: Liste im Vertragsformat, Pflege und die Zuordnungsregel.
 */
class ProductDefinitionsTypeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // In diesem Arbeitsbaum läuft bewusst kein `npm run build`; die
        // Verwaltungsseiten werden ohne Vite-Manifest gerendert.
        $this->withoutVite();
    }

    public function test_index_delivers_the_contract_payload()
    {
        $type = ProductType::factory()->create(['key' => 'maschine', 'label' => 'Maschine', 'sort_order' => 0]);
        $group = ProductAttributeGroup::factory()->create(['key' => 'masse', 'label' => 'Maße']);
        $attribute = ProductAttribute::factory()->inGroup($group)->create(['key' => 'breite', 'label' => 'Breite']);

        $type->groups()->attach($group);
        $type->attributes()->attach($attribute);
        Product::factory()->ofType($type)->create();

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.product-types.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/product-types/index')
                ->has('types', 1)
                ->where('types.0.id', $type->id)
                ->where('types.0.key', 'maschine')
                ->where('types.0.label', 'Maschine')
                ->where('types.0.description', null)
                ->where('types.0.sort_order', 0)
                ->where('types.0.products_count', 1)
                ->where('types.0.group_ids', [$group->id])
                ->where('types.0.attribute_ids', [$attribute->id])
                ->has('groups', 1)
                ->where('groups.0.id', $group->id)
                ->where('groups.0.key', 'masse')
                ->where('groups.0.label', 'Maße')
                ->has('attributes', 1)
                ->where('attributes.0.id', $attribute->id)
                ->where('attributes.0.group_id', $group->id)
                ->where('attributes.0.key', 'breite')
                ->where('attributes.0.label', 'Breite')
                ->where('attributes.0.type', 'text')
                ->where('attributes.0.applies_to', 'product')
                ->where('attributes.0.sort_order', 0));
    }

    public function test_admin_creates_updates_and_deletes_a_product_type()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.product-types.store'), [
            'key' => 'maschine',
            'label' => 'Maschine',
            'description' => 'Werkzeugmaschine',
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Basistyp Maschine angelegt.');

        $type = ProductType::query()->where('key', 'maschine')->firstOrFail();
        $this->assertSame('Werkzeugmaschine', $type->description);
        $this->assertSame(0, $type->sort_order);

        // Der Schlüssel bleibt eindeutig.
        $this->actingAs($admin)->post(route('admin.product-types.store'), [
            'key' => 'maschine',
            'label' => 'Zweite Maschine',
        ])->assertSessionHasErrors('key');

        $this->actingAs($admin)->put(route('admin.product-types.update', $type), [
            'key' => 'maschine',
            'label' => 'Maschinen',
            'description' => null,
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Basistyp Maschinen gespeichert.');

        $this->assertSame('Maschinen', $type->fresh()->label);

        $this->actingAs($admin)->delete(route('admin.product-types.destroy', $type))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Basistyp Maschinen gelöscht.');

        $this->assertNull($type->fresh());
    }

    public function test_product_type_in_use_cannot_be_deleted()
    {
        $admin = User::factory()->admin()->create();
        $type = ProductType::factory()->create(['label' => 'Maschine']);
        Product::factory()->ofType($type)->create();

        $this->actingAs($admin)->delete(route('admin.product-types.destroy', $type))
            ->assertSessionHasErrors(['product_type' => 'Der Basistyp wird noch von 1 Produkt verwendet.']);

        $this->assertNotNull($type->fresh());
    }

    public function test_assignments_replace_the_whole_set()
    {
        $admin = User::factory()->admin()->create();

        $type = ProductType::factory()->create();
        $oldGroup = ProductAttributeGroup::factory()->create();
        $oldAttribute = ProductAttribute::factory()->inGroup($oldGroup)->create();
        $type->groups()->attach($oldGroup);
        $type->attributes()->attach($oldAttribute);

        $newGroup = ProductAttributeGroup::factory()->create();
        $newAttribute = ProductAttribute::factory()->inGroup($newGroup)->create();

        $this->actingAs($admin)->put(route('admin.product-types.assignments', $type), [
            'group_ids' => [$newGroup->id],
            'attribute_ids' => [$newAttribute->id],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Zuordnungen gespeichert.');

        $this->assertSame([$newGroup->id], $type->groups()->pluck('product_attribute_groups.id')->all());
        $this->assertSame([$newAttribute->id], $type->attributes()->pluck('product_attributes.id')->all());
    }

    public function test_attribute_of_an_unassigned_group_falls_out_and_is_counted()
    {
        $admin = User::factory()->admin()->create();

        $type = ProductType::factory()->create();
        $group = ProductAttributeGroup::factory()->create();
        $kept = ProductAttribute::factory()->inGroup($group)->create();
        $dropped = ProductAttribute::factory()->inGroup(ProductAttributeGroup::factory()->create())->create();
        // Ohne Gruppe ist ein Attribut direkt zuordenbar („Allgemein").
        $loose = ProductAttribute::factory()->create(['group_id' => null]);

        $this->actingAs($admin)->put(route('admin.product-types.assignments', $type), [
            'group_ids' => [$group->id],
            'attribute_ids' => [$kept->id, $dropped->id, $loose->id],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Zuordnungen gespeichert. Zuordnungen zu Basistypen entfernt: 1');

        $assigned = $type->attributes()->pluck('product_attributes.id')->all();
        sort($assigned);

        $expected = [$kept->id, $loose->id];
        sort($expected);

        $this->assertSame($expected, $assigned);
        $this->assertSame([$group->id], $type->groups()->pluck('product_attribute_groups.id')->all());
    }

    public function test_assignments_reject_unknown_ids()
    {
        $admin = User::factory()->admin()->create();
        $type = ProductType::factory()->create();
        $group = ProductAttributeGroup::factory()->create();

        $this->actingAs($admin)->put(route('admin.product-types.assignments', $type), [
            'group_ids' => [$group->id],
            'attribute_ids' => [9999],
        ])->assertSessionHasErrors('attribute_ids.0');

        $this->assertSame([], $type->groups()->pluck('product_attribute_groups.id')->all());
    }
}
