<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductType;
use Database\Seeders\InfoProduktSeeder;
use Database\Seeders\LehrgangSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Abgrenzung und Überschneidung zweier Basistypen: InfoProdukt gegen das
 * Veranstaltungsprodukt (Lehrgang).
 */
class InfoProduktSeederTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{0: ProductType, 1: ProductType}
     */
    private function seedBothTypes(): array
    {
        $this->seed(LehrgangSeeder::class);
        $this->seed(InfoProduktSeeder::class);

        return [
            ProductType::query()->where('key', 'lehrgang')->firstOrFail(),
            ProductType::query()->where('key', 'info_produkt')->firstOrFail(),
        ];
    }

    public function test_the_shared_fields_hang_in_both_types(): void
    {
        [$lehrgang, $infoProdukt] = $this->seedBothTypes();

        $shared = $infoProdukt->attributes()->pluck('key')
            ->intersect($lehrgang->attributes()->pluck('key'))
            ->values();

        // Genau die Felder aus der Grunddaten-/Preiswelt werden geteilt.
        $expected = [
            'pi_versanddatum', 'pi_produktmanager', 'pi_telefon', 'pi_kundeninformation',
            'pi_erfasst_von', 'pi_geprueft_von', 'pi_geschaeftsfeld', 'pi_medienart',
            'pi_vertriebstyp', 'pi_preis_netto', 'pi_preis_brutto', 'pi_sonstige_besonderheiten',
        ];

        $this->assertSame(
            collect($expected)->sort()->values()->all(),
            $shared->sort()->values()->all(),
        );
    }

    public function test_the_own_fields_are_delimited_from_the_event_product(): void
    {
        [$lehrgang, $infoProdukt] = $this->seedBothTypes();

        $own = $infoProdukt->attributes()->pluck('key')
            ->diff($lehrgang->attributes()->pluck('key'))
            ->values();

        // 26 eigene Felder, alle mit dem eigenen Präfix.
        $this->assertCount(26, $own);
        $this->assertTrue($own->every(fn (string $key) => str_starts_with($key, 'ip_')));

        // Veranstaltungsfelder dürfen hier nicht hängen.
        foreach (['pi_produktnummer', 'pi_termine', 'pi_anmeldeschluss', 'pi_tn_min', 'pi_titel', 'pi_lms_bestandteile'] as $key) {
            $this->assertNotContains($key, $own->all());
            $this->assertTrue($lehrgang->attributes()->pluck('key')->contains($key));
        }
    }

    public function test_the_type_borrows_the_tabs_of_the_shared_fields(): void
    {
        [, $infoProdukt] = $this->seedBothTypes();

        $labels = $infoProdukt->groups()->orderBy('sort_order')->pluck('label')->all();

        // Die geliehenen Reiter der geteilten Felder ...
        foreach (['PI-Kopfdaten', 'Klassifizierung', 'Abwicklung & Freigabe', 'Preis & Anmeldung', 'Besonderheiten'] as $borrowed) {
            $this->assertContains($borrowed, $labels);
        }

        // ... und die eigenen vier.
        foreach (['Grunddaten Produktinformation', 'Produktart/Standardvariante', 'Details', 'Preiseingaben'] as $own) {
            $this->assertContains($own, $labels);
        }

        $this->assertCount(9, $labels);
    }

    public function test_it_seeds_the_lbw_product_with_both_editions(): void
    {
        $this->seedBothTypes();

        $product = Product::query()->where('sku', '1203')->firstOrFail();

        $this->assertSame('LBW', $product->name);
        $this->assertSame('info_produkt', $product->type->key);
        $this->assertSame(13, $product->attributeValues()->count());

        $variants = $product->variants()->get();
        $this->assertSame(['Print-Ausgabe', 'Premium-Ausgabe'], $variants->pluck('name')->all());
        $this->assertSame(['120397', '5120397'], $variants->pluck('sku')->all());

        // Preise und COS unterscheiden die beiden Ausgaben.
        $values = fn (string $sku, string $key) => $variants->firstWhere('sku', $sku)
            ->attributeValues()
            ->whereHas('attribute', fn ($query) => $query->where('key', $key))
            ->firstOrFail()
            ->value;

        $this->assertEquals(117.88, $values('120397', 'pi_preis_netto'));
        $this->assertEquals(171.82, $values('5120397', 'pi_preis_netto'));
        $this->assertSame('Nein', $values('120397', 'ip_cos'));
        $this->assertSame('Ja', $values('5120397', 'ip_cos'));
        $this->assertSame('analog', $values('120397', 'pi_medienart'));
        $this->assertSame('hybrid', $values('5120397', 'pi_medienart'));
    }

    public function test_it_leaves_the_event_product_untouched_and_is_idempotent(): void
    {
        [$lehrgang] = $this->seedBothTypes();

        $this->seed(InfoProduktSeeder::class);

        $this->assertSame(44, $lehrgang->fresh()->attributes()->count());
        $this->assertSame(7, $lehrgang->fresh()->groups()->count());
        $this->assertSame(1, ProductType::query()->where('key', 'info_produkt')->count());
        $this->assertSame(26, ProductAttribute::query()->where('key', 'like', 'ip_%')->count());
        $this->assertSame(1, Product::query()->where('sku', '1203')->count());
    }
}
