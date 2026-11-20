<?php

namespace Tests\Feature\Admin;

use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Der Rechte-Zugang des Definitions-Bereichs: erst der 403-Fall ohne Recht,
 * dann die Seiten selbst.
 */
class ProductDefinitionsAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // In diesem Arbeitsbaum läuft bewusst kein `npm run build`; die
        // Verwaltungsseiten werden ohne Vite-Manifest gerendert.
        $this->withoutVite();
    }

    public function test_product_types_page_requires_permission()
    {
        $this->actingAs(User::factory()->create())
            ->get(route('admin.product-types.index'))
            ->assertForbidden();

        $this->actingAs(User::factory()->withPermissions(['product_definitions' => ['view']])->create())
            ->get(route('admin.product-types.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/product-types/index')
                ->has('types')
                ->has('groups')
                ->has('attributes'));
    }

    public function test_product_attributes_page_requires_permission()
    {
        $this->actingAs(User::factory()->create())
            ->get(route('admin.product-attributes.index'))
            ->assertForbidden();

        $this->actingAs(User::factory()->withPermissions(['product_definitions' => ['view']])->create())
            ->get(route('admin.product-attributes.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/product-attributes/index')
                ->has('groups')
                ->has('attributes')
                ->has('attributeTypes')
                ->has('columnTypes')
                ->has('appliesTo'));
    }

    public function test_every_write_route_is_closed_for_readers()
    {
        $this->actingAs(User::factory()->withPermissions(['product_definitions' => ['view']])->create());

        $type = ProductType::factory()->create();
        $group = ProductAttributeGroup::factory()->create();
        $attribute = ProductAttribute::factory()->create();

        $this->post(route('admin.product-types.store'), ['key' => 'neu', 'label' => 'Neu'])->assertForbidden();
        $this->put(route('admin.product-types.update', $type), ['key' => 'neu', 'label' => 'Neu'])->assertForbidden();
        $this->delete(route('admin.product-types.destroy', $type))->assertForbidden();
        $this->put(route('admin.product-types.assignments', $type), ['group_ids' => [], 'attribute_ids' => []])->assertForbidden();

        $this->post(route('admin.product-attributes.store'), ['key' => 'neu', 'label' => 'Neu', 'type' => 'text', 'applies_to' => 'product'])->assertForbidden();
        $this->post(route('admin.product-attributes.reorder'), ['attributes' => []])->assertForbidden();
        $this->put(route('admin.product-attributes.update', $attribute), ['key' => 'neu', 'label' => 'Neu', 'type' => 'text', 'applies_to' => 'product'])->assertForbidden();
        $this->delete(route('admin.product-attributes.destroy', $attribute))->assertForbidden();

        $this->post(route('admin.product-attribute-groups.store'), ['key' => 'neu', 'label' => 'Neu'])->assertForbidden();
        $this->post(route('admin.product-attribute-groups.reorder'), ['groups' => []])->assertForbidden();
        $this->put(route('admin.product-attribute-groups.update', $group), ['key' => 'neu', 'label' => 'Neu'])->assertForbidden();
        $this->delete(route('admin.product-attribute-groups.destroy', $group))->assertForbidden();

        $this->assertNotNull($type->fresh());
        $this->assertNotNull($group->fresh());
        $this->assertNotNull($attribute->fresh());
    }
}
