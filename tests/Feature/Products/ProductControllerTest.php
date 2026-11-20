<?php

namespace Tests\Feature\Products;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * Produktliste und Produktmaske über HTTP — wie ein Aufrufer, ohne die
 * Controller-Methoden direkt zu rufen.
 */
class ProductControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        // Die Produktseiten entstehen in der Frontend-Karte; ohne Vite-Mock
        // scheitert das Rendern der Hülle am fehlenden Manifest-Eintrag.
        $this->withoutVite();

        $this->admin = User::factory()->admin()->create();
    }

    public function test_products_index_lists_products_with_their_type_and_variant_count(): void
    {
        $type = ProductType::factory()->create(['key' => 'getriebe', 'label' => 'Getriebe']);
        $otherType = ProductType::factory()->create();

        $product = Product::factory()->ofType($type)->create(['name' => 'Alpha', 'sort_order' => 0]);
        ProductVariant::factory()->count(2)->create(['product_id' => $product->id]);
        Product::factory()->ofType($otherType)->create(['name' => 'Beta', 'sort_order' => 1]);

        $response = $this->actingAs($this->admin)->get(route('products.index'))->assertOk();

        $response->assertInertia(fn ($page) => $page
            // Die TSX-Datei entsteht in der Frontend-Karte, der Name steht hier fest.
            ->component('products/index', false)
            ->has('products', 2)
            ->has('productTypes', 2));

        $products = collect($response->inertiaProps()['products'])->keyBy('name');

        $this->assertSame(2, $products['Alpha']['variants_count']);
        $this->assertSame(0, $products['Beta']['variants_count']);
        $this->assertSame(['id' => $type->id, 'key' => 'getriebe', 'label' => 'Getriebe'], $products['Alpha']['type']);
    }

    public function test_products_index_can_be_filtered_by_type(): void
    {
        $typeA = ProductType::factory()->create();
        $typeB = ProductType::factory()->create();

        Product::factory()->ofType($typeA)->create(['name' => 'Alpha']);
        Product::factory()->ofType($typeB)->create(['name' => 'Beta']);

        $this->actingAs($this->admin)
            ->get(route('products.index', ['product_type_id' => $typeA->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('products', 1)
                ->where('products.0.name', 'Alpha'));
    }

    public function test_products_index_requires_the_view_permission(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('products.index'))
            ->assertForbidden();
    }

    public function test_product_is_created_with_the_next_sort_order(): void
    {
        $type = ProductType::factory()->create();
        Product::factory()->ofType($type)->create(['sort_order' => 4]);

        $response = $this->actingAs($this->admin)->post(route('products.store'), [
            'product_type_id' => $type->id,
            'name' => 'Neues Produkt',
            'sku' => '',
            'description' => null,
        ]);

        $product = Product::query()->where('name', 'Neues Produkt')->firstOrFail();

        $response->assertRedirect(route('products.show', $product))
            ->assertInertiaFlash('toast.message', 'Produkt Neues Produkt angelegt.');

        $this->assertSame($type->id, $product->product_type_id);
        $this->assertSame(5, $product->sort_order);
        $this->assertNull($product->sku);
    }

    public function test_store_rejects_an_unknown_base_type(): void
    {
        $this->actingAs($this->admin)
            ->post(route('products.store'), ['product_type_id' => 999, 'name' => 'Ohne Typ'])
            ->assertSessionHasErrors('product_type_id');

        $this->assertDatabaseCount('products', 0);
    }

    public function test_product_update_saves_the_header_and_keeps_values_on_type_change(): void
    {
        $typeA = ProductType::factory()->create();
        $typeB = ProductType::factory()->create();
        $attribute = $this->createAttribute($typeA, 'text');

        $product = Product::factory()->ofType($typeA)->create(['name' => 'Alt']);
        $product->attributeValues()->create(['attribute_id' => $attribute->id, 'value' => 'bleibt']);

        $this->actingAs($this->admin)->put(route('products.update', $product), [
            'product_type_id' => $typeB->id,
            'name' => 'Neu',
            'sku' => 'SKU-1',
            'description' => 'Beschreibung',
        ])->assertSessionHasNoErrors()
            ->assertInertiaFlash('toast.message', 'Produkt Neu gespeichert.');

        $product->refresh();

        $this->assertSame('Neu', $product->name);
        $this->assertSame('SKU-1', $product->sku);
        $this->assertSame('Beschreibung', $product->description);
        $this->assertSame($typeB->id, $product->product_type_id);

        // Ein Typwechsel löscht keine Werte.
        $this->assertDatabaseHas('product_attribute_values', [
            'product_id' => $product->id,
            'attribute_id' => $attribute->id,
        ]);
    }

    public function test_product_show_exposes_only_the_attributes_and_groups_of_its_type(): void
    {
        $groupA = ProductAttributeGroup::factory()->create(['key' => 'technik', 'label' => 'Technik']);
        $typeA = ProductType::factory()->create(['label' => 'Getriebe']);
        $typeA->groups()->attach($groupA);
        $attributeA = ProductAttribute::factory()->inGroup($groupA)->ofType('select', ['a', 'b'])->create();
        $typeA->attributes()->attach($attributeA);

        $groupB = ProductAttributeGroup::factory()->create();
        $typeB = ProductType::factory()->create();
        $typeB->groups()->attach($groupB);
        $typeB->attributes()->attach(ProductAttribute::factory()->inGroup($groupB)->create());

        $product = Product::factory()->ofType($typeA)->create();

        $response = $this->actingAs($this->admin)->get(route('products.show', $product))->assertOk();

        $response->assertInertia(fn ($page) => $page->component('products/show', false));

        $props = $response->inertiaProps();

        $this->assertSame('Getriebe', $props['product']['type']['label']);
        $this->assertSame([$attributeA->id], array_column($props['attributes'], 'id'));
        $this->assertSame([$groupA->id], array_column($props['attributeGroups'], 'id'));
        $this->assertSame(['a', 'b'], $props['attributes'][0]['options']);
        $this->assertSame('select', $props['attributes'][0]['type']);
        $this->assertArrayHasKey('table', $props['attributeTypes']);
        // Für „Produkt bearbeiten“ in der Maske: alle Basistypen zur Auswahl.
        $this->assertEqualsCanonicalizing(
            [$typeA->id, $typeB->id],
            array_column($props['productTypes'], 'id'),
        );
    }

    public function test_product_show_resolves_inherited_and_overridden_variant_values(): void
    {
        $type = ProductType::factory()->create();
        $inherited = $this->createAttribute($type, 'text');
        $variantOnly = $this->createAttribute($type, 'text', null, 'variant');

        $product = Product::factory()->ofType($type)->create();
        $product->attributeValues()->create(['attribute_id' => $inherited->id, 'value' => 'geerbt']);

        $plain = ProductVariant::factory()->create(['product_id' => $product->id, 'name' => 'Ohne Überschreibung']);
        $override = ProductVariant::factory()->create(['product_id' => $product->id, 'name' => 'Mit Überschreibung']);
        $override->attributeValues()->create(['attribute_id' => $inherited->id, 'value' => 'eigen']);
        $override->attributeValues()->create(['attribute_id' => $variantOnly->id, 'value' => 'nur Variante']);

        $props = $this->actingAs($this->admin)
            ->get(route('products.show', $product))
            ->assertOk()
            ->inertiaProps();

        $variants = collect($props['variants'])->keyBy('name');

        $this->assertSame(
            ['value' => 'geerbt', 'inherited' => true],
            $variants['Ohne Überschreibung']['resolved_attribute_values'][$inherited->id],
        );
        $this->assertArrayNotHasKey(
            $variantOnly->id,
            $variants['Ohne Überschreibung']['resolved_attribute_values'],
        );
        $this->assertSame(
            ['value' => 'eigen', 'inherited' => false],
            $variants['Mit Überschreibung']['resolved_attribute_values'][$inherited->id],
        );
        $this->assertSame(
            ['value' => 'nur Variante', 'inherited' => false],
            $variants['Mit Überschreibung']['resolved_attribute_values'][$variantOnly->id],
        );
        $this->assertSame('geerbt', $props['attributeValues'][$inherited->id]);
        $this->assertArrayNotHasKey($variantOnly->id, $props['attributeValues']);
    }

    public function test_product_destroy_removes_variants_and_values_with_a_toast(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'text');

        $product = Product::factory()->ofType($type)->create(['name' => 'Altgerät']);
        $product->attributeValues()->create(['attribute_id' => $attribute->id, 'value' => 'x']);

        $variant = ProductVariant::factory()->create(['product_id' => $product->id]);
        $variant->attributeValues()->create(['attribute_id' => $attribute->id, 'value' => 'y']);

        $this->actingAs($this->admin)
            ->delete(route('products.destroy', $product))
            ->assertRedirect(route('products.index'))
            ->assertInertiaFlash('toast.message', 'Produkt Altgerät gelöscht.');

        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        $this->assertDatabaseMissing('product_variants', ['id' => $variant->id]);
        $this->assertDatabaseMissing('product_attribute_values', ['product_id' => $product->id]);
        $this->assertDatabaseMissing('product_variant_attribute_values', ['variant_id' => $variant->id]);
    }

    public function test_update_attributes_stores_values_and_deletes_the_row_on_empty_input(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'text');
        $product = Product::factory()->ofType($type)->create();

        $this->putValue($product, $attribute, 'Hallo')
            ->assertSessionHasNoErrors()
            ->assertInertiaFlash('toast.message', 'Produkt '.$product->name.' gespeichert.');

        $this->assertSame('Hallo', $product->attributeValues()->firstOrFail()->value);

        foreach (['', null, []] as $empty) {
            $this->putValue($product, $attribute, 'Hallo')->assertSessionHasNoErrors();

            $this->putValue($product, $attribute, $empty)->assertSessionHasNoErrors();

            $this->assertDatabaseMissing('product_attribute_values', [
                'product_id' => $product->id,
                'attribute_id' => $attribute->id,
            ]);
        }
    }

    public function test_update_attributes_ignores_variant_scoped_and_foreign_attributes(): void
    {
        $type = ProductType::factory()->create();
        $own = $this->createAttribute($type, 'text');
        $variantOnly = $this->createAttribute($type, 'text', null, 'variant');

        $foreignType = ProductType::factory()->create();
        $foreign = $this->createAttribute($foreignType, 'text');

        $product = Product::factory()->ofType($type)->create();

        $this->actingAs($this->admin)->put(route('products.attributes', $product), [
            'attributes' => [
                ['attribute_id' => $own->id, 'value' => 'gilt'],
                ['attribute_id' => $variantOnly->id, 'value' => 'ignoriert'],
                ['attribute_id' => $foreign->id, 'value' => 'ignoriert'],
                ['attribute_id' => 987654, 'value' => 'ignoriert'],
            ],
        ])->assertSessionHasNoErrors();

        $this->assertSame([$own->id], $product->attributeValues()->pluck('attribute_id')->all());
    }

    public function test_updating_attributes_requires_the_update_permission(): void
    {
        $product = Product::factory()->create();

        $this->actingAs(User::factory()->create())
            ->put(route('products.attributes', $product), ['attributes' => []])
            ->assertForbidden();
    }

    public function test_integer_attribute_rejects_non_numeric_values(): void
    {
        [$product, $attribute] = $this->productWithAttribute('integer');

        $this->putValue($product, $attribute, 'vierzig')->assertSessionHasErrors("values.{$attribute->id}");
        $this->assertDatabaseCount('product_attribute_values', 0);

        $this->putValue($product, $attribute, 42)->assertSessionHasNoErrors();

        $this->assertSame(42, $product->attributeValues()->firstOrFail()->value);
    }

    public function test_decimal_attribute_rejects_non_numeric_values(): void
    {
        [$product, $attribute] = $this->productWithAttribute('decimal');

        $this->putValue($product, $attribute, '3,5')->assertSessionHasErrors("values.{$attribute->id}");

        $this->putValue($product, $attribute, '3.50')->assertSessionHasNoErrors();

        $this->assertSame('3.50', $product->attributeValues()->firstOrFail()->value);
    }

    public function test_url_attribute_rejects_values_that_are_not_links(): void
    {
        [$product, $attribute] = $this->productWithAttribute('url');

        $this->putValue($product, $attribute, 'kein-link')->assertSessionHasErrors("values.{$attribute->id}");
        $this->assertDatabaseCount('product_attribute_values', 0);

        $this->putValue($product, $attribute, 'https://example.test/produkt')->assertSessionHasNoErrors();

        $this->assertSame('https://example.test/produkt', $product->attributeValues()->firstOrFail()->value);
    }

    public function test_select_attribute_only_accepts_its_options(): void
    {
        [$product, $attribute] = $this->productWithAttribute('select', ['a', 'b']);

        $this->putValue($product, $attribute, 'c')->assertSessionHasErrors("values.{$attribute->id}");
        $this->assertDatabaseCount('product_attribute_values', 0);

        $this->putValue($product, $attribute, 'b')->assertSessionHasNoErrors();

        $this->assertSame('b', $product->attributeValues()->firstOrFail()->value);
    }

    public function test_multiselect_attribute_only_accepts_its_options(): void
    {
        [$product, $attribute] = $this->productWithAttribute('multiselect', ['a', 'b']);

        $this->putValue($product, $attribute, ['a', 'c'])->assertSessionHasErrors("values.{$attribute->id}.1");
        $this->assertDatabaseCount('product_attribute_values', 0);

        $this->putValue($product, $attribute, ['a', 'b'])->assertSessionHasNoErrors();

        $this->assertSame(['a', 'b'], $product->attributeValues()->firstOrFail()->value);
    }

    public function test_table_attribute_checks_every_cell_against_its_column_type(): void
    {
        [$product, $attribute] = $this->productWithAttribute('table', [
            'columns' => [
                ['key' => 'breite', 'label' => 'Breite', 'type' => 'integer'],
                ['key' => 'farbe', 'label' => 'Farbe', 'type' => 'select', 'options' => ['rot', 'blau']],
            ],
        ]);

        $this->putValue($product, $attribute, [['breite' => 120, 'farbe' => 'rot']])->assertSessionHasNoErrors();
        $this->assertDatabaseCount('product_attribute_values', 1);

        $this->putValue($product, $attribute, [['breite' => 'breit', 'farbe' => 'rot']])
            ->assertSessionHasErrors("values.{$attribute->id}.0.breite");

        $this->putValue($product, $attribute, [['breite' => 120, 'farbe' => 'grün']])
            ->assertSessionHasErrors("values.{$attribute->id}.0.farbe");
    }

    public function test_table_attribute_rejects_unknown_columns(): void
    {
        [$product, $attribute] = $this->productWithAttribute('table', [
            'columns' => [
                ['key' => 'breite', 'label' => 'Breite', 'type' => 'integer'],
            ],
        ]);

        $this->putValue($product, $attribute, [['hoehe' => 10]])
            ->assertSessionHasErrors(["values.{$attribute->id}.0.hoehe" => 'Unbekannte Spalte hoehe.']);

        $this->assertDatabaseCount('product_attribute_values', 0);
    }

    public function test_value_errors_name_the_attribute(): void
    {
        [$product, $attribute] = $this->productWithAttribute('integer');
        $attribute->update(['label' => 'Seitenzahl']);

        $this->putValue($product, $attribute, 'vierzig')
            ->assertSessionHasErrors(["values.{$attribute->id}" => 'Seitenzahl muss eine ganze Zahl sein.']);
    }

    public function test_table_value_must_be_a_list_of_rows(): void
    {
        [$product, $attribute] = $this->productWithAttribute('table', [
            'columns' => [['key' => 'breite', 'label' => 'Breite', 'type' => 'integer']],
        ]);

        $this->putValue($product, $attribute, ['erste' => ['breite' => 1]])
            ->assertSessionHasErrors("values.{$attribute->id}");

        $this->assertDatabaseCount('product_attribute_values', 0);
    }

    public function test_product_can_be_created_without_optional_fields(): void
    {
        $type = ProductType::factory()->create();

        $this->actingAs($this->admin)
            ->post(route('products.store'), ['product_type_id' => $type->id, 'name' => 'Ohne SKU'])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $this->assertDatabaseHas('products', ['name' => 'Ohne SKU', 'sku' => null, 'description' => null]);
    }

    public function test_variants_do_not_inherit_values_of_variant_only_attributes(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'text');
        $product = Product::factory()->ofType($type)->create();
        ProductVariant::factory()->create(['product_id' => $product->id]);

        // Wert von früher, danach wurde die Reichweite auf Varianten umgestellt.
        $product->attributeValues()->create(['attribute_id' => $attribute->id, 'value' => 'alt']);
        $attribute->update(['applies_to' => 'variant']);

        $this->actingAs($this->admin)
            ->get(route('products.show', $product))
            ->assertInertia(fn ($page) => $page
                ->where('variants.0.resolved_attribute_values', []));
    }

    /**
     * @param  array<string, mixed>|null  $options
     */
    private function createAttribute(
        ProductType $type,
        string $attributeType,
        ?array $options = null,
        string $appliesTo = 'product',
    ): ProductAttribute {
        $attribute = ProductAttribute::factory()
            ->ofType($attributeType, $options)
            ->appliesTo($appliesTo)
            ->create();

        $type->attributes()->attach($attribute);

        return $attribute;
    }

    /**
     * @param  array<string, mixed>|null  $options
     * @return array{0: Product, 1: ProductAttribute}
     */
    private function productWithAttribute(string $attributeType, ?array $options = null): array
    {
        $type = ProductType::factory()->create();

        return [Product::factory()->ofType($type)->create(), $this->createAttribute($type, $attributeType, $options)];
    }

    private function putValue(Product $product, ProductAttribute $attribute, mixed $value): TestResponse
    {
        return $this->actingAs($this->admin)->put(route('products.attributes', $product), [
            'attributes' => [
                ['attribute_id' => $attribute->id, 'value' => $value],
            ],
        ]);
    }
}
