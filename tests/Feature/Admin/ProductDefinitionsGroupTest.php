<?php

namespace Tests\Feature\Admin;

use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Attributgruppen: Pflege, Reihenfolge und das Löschen mit Folgen.
 */
class ProductDefinitionsGroupTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // In diesem Arbeitsbaum läuft bewusst kein `npm run build`; die
        // Verwaltungsseiten werden ohne Vite-Manifest gerendert.
        $this->withoutVite();
    }

    public function test_admin_creates_updates_and_deletes_a_group()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.product-attribute-groups.store'), [
            'key' => 'masse',
            'label' => 'Maße',
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attributgruppe Maße angelegt.');

        $group = ProductAttributeGroup::query()->where('key', 'masse')->firstOrFail();
        $this->assertSame('Maße', $group->label);
        $this->assertSame(0, $group->sort_order);

        // Der Schlüssel bleibt eindeutig.
        $this->actingAs($admin)->post(route('admin.product-attribute-groups.store'), [
            'key' => 'masse',
            'label' => 'Noch ein Maß',
        ])->assertSessionHasErrors('key');

        $this->actingAs($admin)->put(route('admin.product-attribute-groups.update', $group), [
            'key' => 'masse',
            'label' => 'Abmessungen',
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attributgruppe Abmessungen gespeichert.');

        $this->assertSame('Abmessungen', $group->fresh()->label);
    }

    public function test_group_deletion_keeps_its_attributes_and_their_assignments()
    {
        $admin = User::factory()->admin()->create();

        $group = ProductAttributeGroup::factory()->create(['label' => 'Maße']);
        $attribute = ProductAttribute::factory()->inGroup($group)->create(['key' => 'breite']);
        $type = ProductType::factory()->create();
        $type->groups()->attach($group);
        $type->attributes()->attach($attribute);

        $this->actingAs($admin)->delete(route('admin.product-attribute-groups.destroy', $group))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attributgruppe Maße gelöscht.');

        $this->assertNull($group->fresh());
        // Das Attribut bleibt und rutscht nach „Allgemein".
        $this->assertNotNull($attribute->fresh());
        $this->assertNull($attribute->fresh()->group_id);
        // Die Zuordnung zum Basistyp bleibt bestehen — gruppenlose Attribute
        // sind direkt zuordenbar.
        $this->assertDatabaseHas('product_type_attribute', [
            'product_type_id' => $type->id,
            'attribute_id' => $attribute->id,
        ]);
        $this->assertDatabaseMissing('product_type_attribute_group', [
            'product_type_id' => $type->id,
            'group_id' => $group->id,
        ]);
    }

    public function test_group_order_is_saved_through_the_reorder_route()
    {
        $admin = User::factory()->admin()->create();

        $first = ProductAttributeGroup::factory()->create(['sort_order' => 0]);
        $second = ProductAttributeGroup::factory()->create(['sort_order' => 1]);

        $this->actingAs($admin)->post(route('admin.product-attribute-groups.reorder'), [
            'groups' => [
                ['id' => $first->id, 'sort_order' => 1],
                ['id' => $second->id, 'sort_order' => 0],
            ],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Reihenfolge aktualisiert.');

        $this->assertSame(1, $first->fresh()->sort_order);
        $this->assertSame(0, $second->fresh()->sort_order);

        $this->actingAs($admin)->post(route('admin.product-attribute-groups.reorder'), [
            'groups' => [['id' => 9999, 'sort_order' => 0]],
        ])->assertSessionHasErrors('groups.0.id');
    }
}
