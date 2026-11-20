<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductType;
use Database\Seeders\VeranstaltungSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Die Vorlage aus ArchStudio (Produktinformation 79450) als PRIMS-Fixture.
 */
class VeranstaltungSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_seeds_the_event_type_with_groups_and_attributes(): void
    {
        $this->seed(VeranstaltungSeeder::class);

        $type = ProductType::query()->where('key', 'veranstaltung')->firstOrFail();

        $this->assertSame(
            ['PI-Kopfdaten', 'Grunddaten', 'Klassifizierung', 'Abwicklung & Freigabe', 'Veranstaltung', 'Preis & Anmeldung', 'Besonderheiten'],
            $type->groups()->orderBy('sort_order')->pluck('label')->all(),
        );

        $this->assertSame(7, $type->groups()->count());
        $this->assertSame(44, $type->attributes()->count());
        $this->assertSame(25, $type->attributes()->where('applies_to', 'product')->count());
        $this->assertSame(19, $type->attributes()->where('applies_to', 'variant')->count());
    }

    public function test_it_seeds_the_product_with_its_variant_and_values(): void
    {
        $this->seed(VeranstaltungSeeder::class);

        $product = Product::query()->where('sku', '79450')->firstOrFail();

        $this->assertSame('79450 Lehrgang Bauhofleitung', $product->name);
        $this->assertSame('veranstaltung', $product->type->key);
        $this->assertSame(20, $product->attributeValues()->count());

        $variant = $product->variants()->firstOrFail();

        $this->assertSame('79450036', $variant->sku);
        $this->assertSame(16, $variant->attributeValues()->count());

        // Die Termintabelle liegt als Zeilenliste vor, nicht als JSON-Text.
        $termine = $variant->attributeValues()
            ->whereHas('attribute', fn ($query) => $query->where('key', 'pi_termine'))
            ->firstOrFail()
            ->value;

        $this->assertCount(5, $termine);
        $this->assertSame('Tag 5', $termine[4]['bezeichnung']);
        $this->assertSame('12:30', $termine[4]['uhrzeit_bis']);
    }

    public function test_it_is_idempotent(): void
    {
        $this->seed(VeranstaltungSeeder::class);
        $this->seed(VeranstaltungSeeder::class);

        $this->assertSame(1, ProductType::query()->where('key', 'veranstaltung')->count());
        $this->assertSame(44, ProductAttribute::query()->where('key', 'like', 'pi_%')->count());
        $this->assertSame(2, ProductAttribute::query()->where('type', 'table')->count());
        $this->assertSame(1, Product::query()->where('sku', '79450')->count());
        $this->assertSame(16, Product::query()->where('sku', '79450')->firstOrFail()->variants()->firstOrFail()->attributeValues()->count());
    }

    public function test_an_existing_lehrgang_type_is_renamed_instead_of_duplicated(): void
    {
        $old = ProductType::factory()->create(['key' => 'lehrgang', 'label' => 'Lehrgang']);

        $this->seed(VeranstaltungSeeder::class);

        $this->assertSame(1, ProductType::query()->count());
        $this->assertSame('veranstaltung', $old->fresh()->key);
        $this->assertSame('Veranstaltung', $old->fresh()->label);
    }
}
