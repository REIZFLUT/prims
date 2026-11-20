<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductType;
use App\Models\ProductVariant;
use Database\Seeders\VeroeffentlichungSeeder;
use Database\Seeders\VeranstaltungSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Abgrenzung und Überschneidung zweier Basistypen: Veröffentlichung gegen
 * Veranstaltung.
 */
class VeroeffentlichungSeederTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{0: ProductType, 1: ProductType}
     */
    private function seedBothTypes(): array
    {
        $this->seed(VeranstaltungSeeder::class);
        $this->seed(VeroeffentlichungSeeder::class);

        return [
            ProductType::query()->where('key', 'veranstaltung')->firstOrFail(),
            ProductType::query()->where('key', 'veroeffentlichung')->firstOrFail(),
        ];
    }

    public function test_the_shared_fields_hang_in_both_types(): void
    {
        [$veranstaltung, $veroeffentlichung] = $this->seedBothTypes();

        $shared = $veroeffentlichung->attributes()->pluck('key')
            ->intersect($veranstaltung->attributes()->pluck('key'))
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
        [$veranstaltung, $veroeffentlichung] = $this->seedBothTypes();

        $own = $veroeffentlichung->attributes()->pluck('key')
            ->diff($veranstaltung->attributes()->pluck('key'))
            ->values();

        // 40 eigene Felder aus den Blättern 1–5, alle mit dem eigenen Präfix.
        $this->assertCount(40, $own);
        $this->assertTrue($own->every(fn (string $key) => str_starts_with($key, 'ip_')));

        // Veranstaltungsfelder dürfen hier nicht hängen.
        foreach (['pi_produktnummer', 'pi_termine', 'pi_anmeldeschluss', 'pi_tn_min', 'pi_titel', 'pi_lms_bestandteile'] as $key) {
            $this->assertNotContains($key, $own->all());
            $this->assertTrue($veranstaltung->attributes()->pluck('key')->contains($key));
        }
    }

    public function test_the_type_borrows_the_tabs_of_the_shared_fields(): void
    {
        [, $veroeffentlichung] = $this->seedBothTypes();

        $labels = $veroeffentlichung->groups()->orderBy('sort_order')->pluck('label')->all();

        // Die geliehenen Reiter der geteilten Felder ...
        foreach (['PI-Kopfdaten', 'Klassifizierung', 'Abwicklung & Freigabe', 'Preis & Anmeldung', 'Besonderheiten'] as $borrowed) {
            $this->assertContains($borrowed, $labels);
        }

        // ... und die eigenen fünf, einer je Blatt der Vorlage.
        foreach (['Grunddaten Produktinformation', 'Produktart/Standardvariante', 'Details', 'Berechnung Preis', 'Preisangaben'] as $own) {
            $this->assertContains($own, $labels);
        }

        $this->assertCount(10, $labels);
    }

    public function test_it_seeds_the_lbw_product_with_both_editions(): void
    {
        $this->seedBothTypes();

        $product = Product::query()->where('sku', '1203')->firstOrFail();

        $this->assertSame('LBW', $product->name);
        $this->assertSame('veroeffentlichung', $product->type->key);
        $this->assertSame(20, $product->attributeValues()->count());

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
        [$veranstaltung] = $this->seedBothTypes();

        $this->seed(VeroeffentlichungSeeder::class);

        $this->assertSame(44, $veranstaltung->fresh()->attributes()->count());
        $this->assertSame(7, $veranstaltung->fresh()->groups()->count());
        $this->assertSame(1, ProductType::query()->where('key', 'veroeffentlichung')->count());
        $this->assertSame(40, ProductAttribute::query()->where('key', 'like', 'ip_%')->count());
        $this->assertSame(1, Product::query()->where('sku', '1203')->count());
    }

    public function test_values_and_lists_follow_the_real_pi(): void
    {
        $this->seedBothTypes();

        $product = Product::query()->where('sku', '1203')->firstOrFail();
        $value = fn (Product|ProductVariant $target, string $key) => $target->attributeValues()
            ->whereHas('attribute', fn ($query) => $query->where('key', $key))
            ->value('value');
        $print = $product->variants()->where('sku', '120397')->firstOrFail();
        $premium = $product->variants()->where('sku', '5120397')->firstOrFail();

        // Blatt 2: Lieferung „entfällt“ (nicht „Update“ – das ist die Serie).
        $this->assertSame('entfällt', $value($print, 'ip_lieferung'));
        $this->assertSame('Update', $value($print, 'ip_serie'));
        $this->assertSame('51203', $value($premium, 'ip_artikelnummer'));
        $this->assertSame(
            'Planung und Ausführung nach GEG - Energieberatung für nachhaltige Gebäude, rechnerischer Nachweis und praxisnahe Kommentierung - Premium-Ausgabe, Stand März 2026',
            $value($premium, 'ip_titel_rechnung'),
        );

        // Blatt 3: Rechnungszusatz nur bei COS = Ja.
        $this->assertNull($value($print, 'ip_ergaenzung_rechnungstext_cos'));
        $this->assertStringStartsWith('Login zum zugehörigen Online-Anteil', $value($premium, 'ip_ergaenzung_rechnungstext_cos'));

        // Blatt 5: MwSt. und Versandkosten sind zwei Spalten.
        $this->assertSame('7', $value($print, 'ip_mwst'));
        $this->assertSame('Standard', $value($print, 'ip_versandkosten'));

        // Blatt 4: Eingaben der Preisberechnung am Basisprodukt.
        $this->assertSame(186, $value($product, 'ip_seitenzahl'));
        $this->assertCount(3, $value($product, 'ip_zusatzservices'));

        // Wertelisten aus den versteckten Blättern.
        $options = fn (string $key) => ProductAttribute::query()->where('key', $key)->firstOrFail()->options;
        $this->assertCount(21, $options('ip_fachbereich_kostenstelle'));
        $this->assertSame(['Business', 'Consumer'], $options('ip_kundentyp'));
        $this->assertContains('LL Updates 7 %', $options('ip_forum_order'));
    }

    public function test_shared_lists_are_extended_and_survive_a_new_event_run(): void
    {
        $this->seedBothTypes();

        $this->seed(VeranstaltungSeeder::class);

        $this->assertSame(
            ['Information', 'Education', 'Entertainment', 'Solution'],
            ProductAttribute::query()->where('key', 'pi_geschaeftsfeld')->firstOrFail()->options,
        );
    }

    public function test_an_existing_info_produkt_type_is_renamed_instead_of_duplicated(): void
    {
        $this->seed(VeranstaltungSeeder::class);
        $old = ProductType::factory()->create(['key' => 'info_produkt', 'label' => 'InfoProdukt']);

        $this->seed(VeroeffentlichungSeeder::class);

        $this->assertSame(2, ProductType::query()->count());
        $this->assertSame('veroeffentlichung', $old->fresh()->key);
        $this->assertSame('Veröffentlichung', $old->fresh()->label);
    }
}
