<?php

namespace Tests\Feature\Admin;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductAttributeValue;
use App\Models\ProductType;
use App\Models\ProductVariant;
use App\Models\ProductVariantAttributeValue;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Attribute: Liste im Vertragsformat, Typen und Optionen, Zuordnungsfolgen beim
 * Gruppenwechsel, Löschsperre und Reihenfolge.
 */
class ProductDefinitionsAttributeTest extends TestCase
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
        $group = ProductAttributeGroup::factory()->create(['key' => 'masse', 'label' => 'Maße']);
        $attribute = ProductAttribute::factory()->ofType('select', ['Stahl', 'Alu'])->create([
            'group_id' => $group->id,
            'key' => 'werkstoff',
            'label' => 'Werkstoff',
            'description' => 'Auswählen aus Liste',
            'unit' => 'mm',
            'applies_to' => 'variant',
        ]);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.product-attributes.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/product-attributes/index')
                ->has('groups', 1)
                ->where('groups.0.id', $group->id)
                ->where('groups.0.key', 'masse')
                ->where('groups.0.label', 'Maße')
                ->where('groups.0.sort_order', 0)
                ->has('attributes', 1)
                ->where('attributes.0.id', $attribute->id)
                ->where('attributes.0.group_id', $group->id)
                ->where('attributes.0.key', 'werkstoff')
                ->where('attributes.0.label', 'Werkstoff')
                ->where('attributes.0.description', 'Auswählen aus Liste')
                ->where('attributes.0.type', 'select')
                ->where('attributes.0.options', ['Stahl', 'Alu'])
                ->where('attributes.0.unit', 'mm')
                ->where('attributes.0.applies_to', 'variant')
                ->where('attributes.0.sort_order', 0)
                ->has('attributeTypes.text')
                ->has('attributeTypes.table')
                ->has('columnTypes.multiselect')
                ->has('appliesTo.product')
                ->has('appliesTo.variant'));
    }

    public function test_options_are_kept_for_choice_types_and_dropped_otherwise()
    {
        $admin = User::factory()->admin()->create();
        $group = ProductAttributeGroup::factory()->create();

        $this->actingAs($admin)->post(route('admin.product-attributes.store'), [
            'key' => 'werkstoff',
            'label' => 'Werkstoff',
            'description' => 'Ausfüllhinweis',
            'type' => 'select',
            'group_id' => $group->id,
            'unit' => 'mm',
            'applies_to' => 'variant',
            'options' => ['Stahl', 'Alu'],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attribut Werkstoff angelegt.');

        $attribute = ProductAttribute::query()->where('key', 'werkstoff')->firstOrFail();
        $this->assertSame(['Stahl', 'Alu'], $attribute->options);
        $this->assertSame($group->id, $attribute->group_id);
        $this->assertSame('variant', $attribute->applies_to);
        $this->assertSame('mm', $attribute->unit);
        $this->assertSame(0, $attribute->sort_order);

        // Ein Nicht-Auswahltyp behält keine Optionen — auch nicht beim Bearbeiten.
        $this->actingAs($admin)->post(route('admin.product-attributes.store'), [
            'key' => 'laenge',
            'label' => 'Länge',
            'type' => 'integer',
            'applies_to' => 'product',
            'options' => ['Stahl', 'Alu'],
        ])->assertSessionHasNoErrors();

        $this->assertNull(ProductAttribute::query()->where('key', 'laenge')->firstOrFail()->options);

        $this->actingAs($admin)->put(route('admin.product-attributes.update', $attribute), [
            'key' => 'werkstoff',
            'label' => 'Werkstoff',
            'type' => 'text',
            'applies_to' => 'product',
            'options' => ['Stahl', 'Alu'],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attribut Werkstoff gespeichert.');

        $this->assertNull($attribute->fresh()->options);

        // Der Schlüssel bleibt global eindeutig.
        $this->actingAs($admin)->post(route('admin.product-attributes.store'), [
            'key' => 'werkstoff',
            'label' => 'Noch ein Werkstoff',
            'type' => 'text',
            'applies_to' => 'product',
        ])->assertSessionHasErrors('key');
    }

    public function test_every_attribute_type_can_be_created()
    {
        $admin = User::factory()->admin()->create();

        foreach (array_keys(ProductAttribute::getTypes()) as $type) {
            $payload = [
                'key' => 'typ_'.$type,
                'label' => ucfirst($type),
                'type' => $type,
                'applies_to' => 'product',
            ];

            if ($type === 'table') {
                $payload['options'] = ['columns' => [['key' => 'spalte', 'label' => 'Spalte', 'type' => 'text']]];
            } elseif (in_array($type, ['select', 'multiselect'], true)) {
                $payload['options'] = ['eins', 'zwei'];
            }

            $this->actingAs($admin)
                ->post(route('admin.product-attributes.store'), $payload)
                ->assertSessionHasNoErrors();
        }

        $this->assertSame(count(ProductAttribute::getTypes()), ProductAttribute::query()->count());
        // Ohne Angabe wird die Reihenfolge fortlaufend vergeben.
        $this->assertSame(
            range(0, count(ProductAttribute::getTypes()) - 1),
            ProductAttribute::query()->orderBy('sort_order')->pluck('sort_order')->all(),
        );
    }

    public function test_table_attribute_stores_its_columns_and_requires_them()
    {
        $admin = User::factory()->admin()->create();

        $payload = [
            'key' => 'abmessungen',
            'label' => 'Abmessungen',
            'type' => 'table',
            'applies_to' => 'product',
        ];

        $this->actingAs($admin)->post(route('admin.product-attributes.store'), $payload)
            ->assertSessionHasErrors('options');

        $this->actingAs($admin)->post(route('admin.product-attributes.store'), $payload + ['options' => ['columns' => []]])
            ->assertSessionHasErrors('options.columns');

        // Doppelte Spaltenschlüssel.
        $this->actingAs($admin)->post(route('admin.product-attributes.store'), $payload + ['options' => ['columns' => [
            ['key' => 'breite', 'label' => 'Breite', 'type' => 'decimal'],
            ['key' => 'breite', 'label' => 'Tiefe', 'type' => 'decimal'],
        ]]])->assertSessionHasErrors();
        $this->assertNull(ProductAttribute::query()->where('key', 'abmessungen')->first());

        // Unbekannter Spaltentyp.
        $this->actingAs($admin)->post(route('admin.product-attributes.store'), $payload + ['options' => ['columns' => [
            ['key' => 'breite', 'label' => 'Breite', 'type' => 'table'],
        ]]])->assertSessionHasErrors('options.columns.0.type');

        $this->actingAs($admin)->post(route('admin.product-attributes.store'), $payload + ['options' => ['columns' => [
            ['key' => 'breite', 'label' => 'Breite', 'type' => 'decimal', 'unit' => 'mm', 'options' => ['egal']],
            ['key' => 'farbe', 'label' => 'Farbe', 'type' => 'select', 'options' => ['rot', 'blau']],
        ]]])->assertSessionHasNoErrors();

        $attribute = ProductAttribute::query()->where('key', 'abmessungen')->firstOrFail();

        // Eine Spalte behält ihre Auswahlliste nur, wenn sie selbst eine ist.
        $this->assertSame([
            ['key' => 'breite', 'label' => 'Breite', 'type' => 'decimal', 'unit' => 'mm'],
            ['key' => 'farbe', 'label' => 'Farbe', 'type' => 'select', 'options' => ['rot', 'blau']],
        ], $attribute->options['columns']);
    }

    public function test_group_change_drops_assignments_of_types_without_the_new_group()
    {
        $admin = User::factory()->admin()->create();

        $oldGroup = ProductAttributeGroup::factory()->create();
        $newGroup = ProductAttributeGroup::factory()->create();
        $attribute = ProductAttribute::factory()->inGroup($oldGroup)->create(['key' => 'farbe']);

        $typeWithNewGroup = ProductType::factory()->create();
        $typeWithoutNewGroup = ProductType::factory()->create();

        $typeWithNewGroup->groups()->attach([$oldGroup->id, $newGroup->id]);
        $typeWithoutNewGroup->groups()->attach($oldGroup->id);
        $typeWithNewGroup->attributes()->attach($attribute);
        $typeWithoutNewGroup->attributes()->attach($attribute);

        $this->actingAs($admin)->put(route('admin.product-attributes.update', $attribute), [
            'key' => 'farbe',
            'label' => 'Farbe',
            'type' => 'select',
            'group_id' => $newGroup->id,
            'applies_to' => 'product',
            'options' => ['rot'],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attribut Farbe gespeichert. Zuordnungen zu Basistypen entfernt: 1');

        $this->assertDatabaseHas('product_type_attribute', [
            'product_type_id' => $typeWithNewGroup->id,
            'attribute_id' => $attribute->id,
        ]);
        $this->assertDatabaseMissing('product_type_attribute', [
            'product_type_id' => $typeWithoutNewGroup->id,
            'attribute_id' => $attribute->id,
        ]);

        // Zurück nach „Allgemein": die verbliebene Zuordnung bleibt bestehen.
        $this->actingAs($admin)->put(route('admin.product-attributes.update', $attribute), [
            'key' => 'farbe',
            'label' => 'Farbe',
            'type' => 'select',
            'group_id' => null,
            'applies_to' => 'product',
            'options' => ['rot'],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attribut Farbe gespeichert.');

        $this->assertNull($attribute->fresh()->group_id);
        $this->assertDatabaseHas('product_type_attribute', [
            'product_type_id' => $typeWithNewGroup->id,
            'attribute_id' => $attribute->id,
        ]);
    }

    public function test_attribute_in_use_cannot_be_deleted()
    {
        $admin = User::factory()->admin()->create();
        $attribute = ProductAttribute::factory()->create(['label' => 'Werkstoff']);

        $product = Product::factory()->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id]);

        ProductAttributeValue::factory()->create([
            'product_id' => $product->id,
            'attribute_id' => $attribute->id,
            'value' => 'Stahl',
        ]);
        // Ein Wert an der Variante hängt am selben Produkt.
        ProductVariantAttributeValue::factory()->create([
            'variant_id' => $variant->id,
            'attribute_id' => $attribute->id,
            'value' => 'Alu',
        ]);
        // Und ein zweites Produkt mit eigenem Wert.
        ProductAttributeValue::factory()->create([
            'product_id' => Product::factory()->create()->id,
            'attribute_id' => $attribute->id,
            'value' => 'Kupfer',
        ]);

        $this->actingAs($admin)->delete(route('admin.product-attributes.destroy', $attribute))
            ->assertSessionHasErrors(['attribute' => 'Das Attribut ist noch bei 2 Produkten hinterlegt.']);

        $this->assertNotNull($attribute->fresh());

        $attribute->values()->delete();
        $attribute->variantValues()->delete();

        $this->actingAs($admin)->delete(route('admin.product-attributes.destroy', $attribute))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Attribut Werkstoff gelöscht.');

        $this->assertNull($attribute->fresh());
    }

    public function test_type_cannot_change_while_values_exist()
    {
        $admin = User::factory()->admin()->create();
        $attribute = ProductAttribute::factory()->create(['key' => 'werkstoff', 'label' => 'Werkstoff', 'type' => 'text']);

        ProductAttributeValue::factory()->create([
            'product_id' => Product::factory()->create()->id,
            'attribute_id' => $attribute->id,
            'value' => 'Stahl',
        ]);

        $payload = [
            'key' => 'werkstoff',
            'label' => 'Werkstoff',
            'applies_to' => 'product',
        ];

        $this->actingAs($admin)
            ->put(route('admin.product-attributes.update', $attribute), [...$payload, 'type' => 'integer'])
            ->assertSessionHasErrors(['type' => 'Der Typ lässt sich nicht ändern, solange 1 Produkt Werte für dieses Attribut hat.']);

        $this->assertSame('text', $attribute->fresh()->type);

        // Text und Langtext bleiben austauschbar.
        $this->actingAs($admin)
            ->put(route('admin.product-attributes.update', $attribute), [...$payload, 'type' => 'textarea'])
            ->assertSessionHasNoErrors();

        $this->assertSame('textarea', $attribute->fresh()->type);
    }

    public function test_keys_must_be_lowercase_identifiers_and_sort_order_may_be_left_out()
    {
        $admin = User::factory()->admin()->create();
        $attribute = ProductAttribute::factory()->create(['sort_order' => 4]);

        $this->actingAs($admin)
            ->post(route('admin.product-attributes.store'), [
                'key' => 'Farbe Außen',
                'label' => 'Farbe außen',
                'type' => 'text',
                'applies_to' => 'product',
            ])
            ->assertSessionHasErrors('key');

        $this->actingAs($admin)
            ->post(route('admin.product-attributes.store'), [
                'key' => 'masse',
                'label' => 'Maße',
                'type' => 'table',
                'applies_to' => 'product',
                'options' => ['columns' => [['key' => 'breite.cm', 'label' => 'Breite', 'type' => 'integer']]],
            ])
            ->assertSessionHasErrors('options.columns.0.key');

        $this->actingAs($admin)
            ->put(route('admin.product-attributes.update', $attribute), [
                'key' => $attribute->key,
                'label' => 'Neu',
                'type' => $attribute->type,
                'applies_to' => 'product',
                'sort_order' => null,
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(4, $attribute->fresh()->sort_order);
    }

    public function test_attribute_order_is_saved_through_the_reorder_route()
    {
        $admin = User::factory()->admin()->create();

        $first = ProductAttribute::factory()->create(['sort_order' => 0]);
        $second = ProductAttribute::factory()->create(['sort_order' => 1]);

        $this->actingAs($admin)->post(route('admin.product-attributes.reorder'), [
            'attributes' => [
                ['id' => $first->id, 'sort_order' => 1],
                ['id' => $second->id, 'sort_order' => 0],
            ],
        ])->assertSessionHasNoErrors()
            ->assertSessionHas('inertia.flash_data.toast.message', 'Reihenfolge aktualisiert.');

        $this->assertSame(1, $first->fresh()->sort_order);
        $this->assertSame(0, $second->fresh()->sort_order);

        $this->actingAs($admin)->post(route('admin.product-attributes.reorder'), [
            'attributes' => [['id' => 9999, 'sort_order' => 0]],
        ])->assertSessionHasErrors('attributes.0.id');
    }
}
