<?php

namespace Tests\Feature\Products;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductType;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * Varianten und ihre Attributwerte über HTTP — inklusive der Vererbung vom
 * Basisprodukt und der Bindung an das Produkt aus der Route (scopeBindings).
 */
class ProductVariantControllerTest extends TestCase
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

    public function test_variant_is_created_as_the_last_one(): void
    {
        $type = ProductType::factory()->create();
        $product = Product::factory()->ofType($type)->create();
        ProductVariant::factory()->create(['product_id' => $product->id, 'sort_order' => 2]);

        $this->actingAs($this->admin)
            ->post(route('products.variants.store', $product), ['name' => 'Zweite Variante', 'sku' => ''])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Variante Zweite Variante angelegt.');

        $variant = $product->variants()->where('name', 'Zweite Variante')->firstOrFail();

        $this->assertSame(3, $variant->sort_order);
        $this->assertNull($variant->sku);
    }

    public function test_variant_is_renamed(): void
    {
        $product = Product::factory()->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id, 'name' => 'Alt']);

        $this->actingAs($this->admin)
            ->put(route('products.variants.update', [$product, $variant]), ['name' => 'Neu', 'sku' => 'SKU-9'])
            ->assertSessionHasNoErrors()
            ->assertInertiaFlash('toast.message', 'Variante Neu gespeichert.');

        $variant->refresh();

        $this->assertSame('Neu', $variant->name);
        $this->assertSame('SKU-9', $variant->sku);
    }

    public function test_variant_cannot_be_reached_through_another_product(): void
    {
        $product = Product::factory()->create(['name' => 'Eigenes Produkt']);
        $other = Product::factory()->create(['name' => 'Fremdes Produkt']);
        $variant = ProductVariant::factory()->create(['product_id' => $product->id, 'name' => 'Bleibt']);

        $this->actingAs($this->admin)
            ->put(route('products.variants.update', [$other, $variant]), ['name' => 'Fremd'])
            ->assertNotFound();

        $this->actingAs($this->admin)
            ->put(route('products.variants.attributes', [$other, $variant]), ['attributes' => []])
            ->assertNotFound();

        $this->actingAs($this->admin)
            ->delete(route('products.variants.destroy', [$other, $variant]))
            ->assertNotFound();

        $this->assertSame('Bleibt', $variant->fresh()?->name);
    }

    public function test_variant_overrides_the_inherited_value_and_resets_to_it(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'text');

        $product = Product::factory()->ofType($type)->create();
        $product->attributeValues()->create(['attribute_id' => $attribute->id, 'value' => 'geerbt']);

        $variant = ProductVariant::factory()->create(['product_id' => $product->id]);

        $this->putVariantValue($product, $variant, $attribute, 'eigen')->assertSessionHasNoErrors();

        $this->assertSame(
            ['value' => 'eigen', 'inherited' => false],
            $this->resolvedValue($product, $variant, $attribute),
        );

        // Zurücksetzen löscht die Überschreibung — der Produktwert gilt wieder.
        $this->putVariantValue($product, $variant, $attribute, '')->assertSessionHasNoErrors();

        $this->assertSame(0, $variant->attributeValues()->count());
        $this->assertSame(
            ['value' => 'geerbt', 'inherited' => true],
            $this->resolvedValue($product, $variant, $attribute),
        );
    }

    public function test_variant_only_attribute_has_no_product_value(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'text', null, 'variant');

        $product = Product::factory()->ofType($type)->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id]);

        // Ein Produktwert für ein reines Variantenattribut wird still ignoriert.
        $this->actingAs($this->admin)->put(route('products.attributes', $product), [
            'attributes' => [['attribute_id' => $attribute->id, 'value' => 'am Produkt']],
        ])->assertSessionHasNoErrors();

        $this->assertSame(0, $product->attributeValues()->count());

        $this->putVariantValue($product, $variant, $attribute, 'nur Variante')->assertSessionHasNoErrors();

        $this->assertSame(
            ['value' => 'nur Variante', 'inherited' => false],
            $this->resolvedValue($product, $variant, $attribute),
        );

        // Ohne Produktwert bleibt nach dem Zurücksetzen nichts übrig.
        $this->putVariantValue($product, $variant, $attribute, '')->assertSessionHasNoErrors();

        $this->assertNull($this->resolvedValue($product, $variant, $attribute));
    }

    public function test_variant_attributes_ignore_foreign_attribute_ids(): void
    {
        $type = ProductType::factory()->create();
        $own = $this->createAttribute($type, 'text');
        $foreign = ProductAttribute::factory()->ofType('text')->create();

        $product = Product::factory()->ofType($type)->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id]);

        $this->actingAs($this->admin)->put(route('products.variants.attributes', [$product, $variant]), [
            'attributes' => [
                ['attribute_id' => $own->id, 'value' => 'eigen'],
                ['attribute_id' => $foreign->id, 'value' => 'fremd'],
                ['attribute_id' => 424242, 'value' => 'unbekannt'],
            ],
        ])->assertSessionHasNoErrors();

        $this->assertSame([$own->id], $variant->attributeValues()->pluck('attribute_id')->all());
    }

    public function test_variant_values_are_checked_against_the_attribute_type(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'integer');

        $product = Product::factory()->ofType($type)->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id]);

        $this->putVariantValue($product, $variant, $attribute, 'drei')->assertSessionHasErrors("values.{$attribute->id}");
        $this->assertSame(0, $variant->attributeValues()->count());

        $this->putVariantValue($product, $variant, $attribute, 3)->assertSessionHasNoErrors();

        $this->assertSame(3, $variant->attributeValues()->firstOrFail()->value);
    }

    public function test_variant_destroy_removes_its_values(): void
    {
        $type = ProductType::factory()->create();
        $attribute = $this->createAttribute($type, 'text');

        $product = Product::factory()->ofType($type)->create();
        $variant = ProductVariant::factory()->create(['product_id' => $product->id, 'name' => 'Alt']);
        $variant->attributeValues()->create(['attribute_id' => $attribute->id, 'value' => 'weg']);

        $this->actingAs($this->admin)
            ->delete(route('products.variants.destroy', [$product, $variant]))
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Variante Alt gelöscht.');

        $this->assertDatabaseMissing('product_variants', ['id' => $variant->id]);
        $this->assertDatabaseMissing('product_variant_attribute_values', ['variant_id' => $variant->id]);
    }

    public function test_creating_a_variant_requires_the_create_permission(): void
    {
        $product = Product::factory()->create();

        $this->actingAs(User::factory()->create())
            ->post(route('products.variants.store', $product), ['name' => 'Ohne Recht'])
            ->assertForbidden();

        $this->assertDatabaseCount('product_variants', 0);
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

    private function putVariantValue(
        Product $product,
        ProductVariant $variant,
        ProductAttribute $attribute,
        mixed $value,
    ): TestResponse {
        return $this->actingAs($this->admin)->put(route('products.variants.attributes', [$product, $variant]), [
            'attributes' => [
                ['attribute_id' => $attribute->id, 'value' => $value],
            ],
        ]);
    }

    /**
     * Der wirksame Wert der Variante, wie ihn die Produktmaske bekommt.
     *
     * @return array{value: mixed, inherited: bool}|null
     */
    private function resolvedValue(Product $product, ProductVariant $variant, ProductAttribute $attribute): ?array
    {
        $props = $this->actingAs($this->admin)
            ->get(route('products.show', $product))
            ->assertOk()
            ->inertiaProps();

        $variantProps = collect($props['variants'])->firstWhere('id', $variant->id);

        return $variantProps['resolved_attribute_values'][$attribute->id] ?? null;
    }
}
