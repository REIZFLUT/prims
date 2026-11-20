<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

/**
 * Zweiter Basistyp neben dem Lehrgang: „InfoProdukt" — nachgebildet aus der
 * Mappe `120397_PI_AL.xlsx` (Grundprodukt LBW, Ausgaben Print/Premium).
 *
 * Der Zweck ist die **Abgrenzung und Überschneidung** zum Veranstaltungsprodukt:
 *
 *  - `SHARED` listet Felder, die es in beiden Typen gibt. Sie behalten ihren
 *    `pi_*`-Schlüssel und werden dem InfoProdukt zusätzlich zugeordnet — das
 *    ist die gewollte Überschneidung. Mit einem geteilten Attribut wandert
 *    zwangsläufig auch **seine Gruppe** (Reiter) mit, weil ein Attribut genau
 *    einer Gruppe gehört: InfoProdukt zeigt deshalb die Reiter PI-Kopfdaten,
 *    Abwicklung & Freigabe, Klassifizierung, Preis & Anmeldung und
 *    Besonderheiten — darin aber nur die geteilten Felder.
 *  - `ip_*`-Felder sind InfoProdukt-eigen.
 *
 * Zu den Blättern: `1_Grunddaten` (Produktebene), `2_Produktart_Standardvariante`,
 * `3_Details` und `5_Preiseingaben` (Variantenebene). `4_Berechnung Preis` wird
 * bewusst **nicht** abgebildet — das Blatt dient laut eigener Anmerkung nur der
 * Berechnung der Preise.
 *
 * Annahmen, die aus den Fotos nicht beweisbar sind (Liste im Bericht):
 * Wertelisten mit nur einem sichtbaren Eintrag stehen genau so da und müssen im
 * Verwaltungsbereich ergänzt werden; der Rechnungstitel ist im Foto abgeschnitten.
 *
 * Additiv und idempotent:
 *
 *     php artisan db:seed --class=InfoProduktSeeder
 */
class InfoProduktSeeder extends Seeder
{
    private const PRODUCT_SKU = '1203';

    private const PRODUCT_NAME = 'LBW';

    /**
     * Felder, die es in beiden Basistypen gibt (Schlüssel des Lehrgangs).
     *
     * @var array<int, string>
     */
    private const SHARED = [
        'pi_versanddatum',
        'pi_produktmanager',
        'pi_telefon',
        'pi_kundeninformation',
        'pi_erfasst_von',
        'pi_geprueft_von',
        'pi_geschaeftsfeld',
        'pi_medienart',
        'pi_vertriebstyp',
        'pi_preis_netto',
        'pi_preis_brutto',
        'pi_sonstige_besonderheiten',
    ];

    public function run(): void
    {
        $shared = ProductAttribute::query()->whereIn('key', self::SHARED)->get()->keyBy('key');

        if ($shared->count() < count(self::SHARED)) {
            $this->command?->warn('Geteilte Felder fehlen — LehrgangSeeder wird zuerst ausgeführt.');
            $this->call(LehrgangSeeder::class);

            $shared = ProductAttribute::query()->whereIn('key', self::SHARED)->get()->keyBy('key');
        }

        $type = ProductType::query()->updateOrCreate(
            ['key' => 'info_produkt'],
            [
                'label' => 'InfoProdukt',
                'description' => 'Abonnement-/Loseblattprodukt mit Ausgaben (Print, Premium).',
                'sort_order' => 20,
            ],
        );

        $groups = $this->seedGroups();
        $own = $this->seedAttributes($groups);

        // Reiter: die eigenen vier plus die Gruppen, in denen die geteilten
        // Felder zu Hause sind (siehe Klassenkommentar).
        $groupIds = array_map(fn (ProductAttributeGroup $group) => $group->id, array_values($groups));
        $groupIds = array_merge($groupIds, $shared->map(fn (ProductAttribute $a) => $a->group_id)->filter()->unique()->values()->all());

        $type->groups()->sync($groupIds);
        $type->attributes()->sync(array_merge(
            array_map(fn (ProductAttribute $attribute) => $attribute->id, array_values($own)),
            $shared->map(fn (ProductAttribute $attribute) => $attribute->id)->all(),
        ));

        $this->seedProduct($type, $shared, $own);

        $this->command?->info(sprintf(
            'InfoProdukt angelegt: %d Reiter, %d eigene Felder, %d geteilte Felder',
            count($groupIds),
            count($own),
            $shared->count(),
        ));
    }

    /**
     * Die vier eigenen Reiter.
     *
     * @return array<string, ProductAttributeGroup>
     */
    private function seedGroups(): array
    {
        $groups = [];

        foreach ($this->groupDefinitions() as $index => $definition) {
            $groups[$definition['key']] = ProductAttributeGroup::query()->updateOrCreate(
                ['key' => $definition['key']],
                ['label' => $definition['label'], 'sort_order' => 30 + $index],
            );
        }

        return $groups;
    }

    /**
     * @return array<int, array{key: string, label: string}>
     */
    private function groupDefinitions(): array
    {
        return [
            ['key' => 'ip_grunddaten', 'label' => 'Grunddaten Produktinformation'],
            ['key' => 'ip_produktart', 'label' => 'Produktart/Standardvariante'],
            ['key' => 'ip_details', 'label' => 'Details'],
            ['key' => 'ip_preiseingaben', 'label' => 'Preiseingaben'],
        ];
    }

    /**
     * @param  array<string, ProductAttributeGroup>  $groups
     * @return array<string, ProductAttribute>
     */
    private function seedAttributes(array $groups): array
    {
        $attributes = [];

        foreach ($this->attributeDefinitions() as $index => $definition) {
            $attributes[$definition['key']] = ProductAttribute::query()->updateOrCreate(
                ['key' => $definition['key']],
                [
                    'group_id' => $groups[$definition['group']]->id,
                    'label' => $definition['label'],
                    'description' => $definition['description'] ?? null,
                    'type' => $definition['type'],
                    'options' => $definition['options'] ?? null,
                    'unit' => null,
                    'applies_to' => $definition['applies_to'],
                    'sort_order' => $index,
                ],
            );
        }

        return $attributes;
    }

    /**
     * Ein Feld je Zeile der Blätter 1, 2, 3 und 5. `applies_to = product` für
     * das Grunddaten-Blatt, `variant` für die Blätter der Produktarten.
     *
     * @return array<int, array<string, mixed>>
     */
    private function attributeDefinitions(): array
    {
        return [
            // ---- Blatt 1_Grunddaten (Basisprodukt).
            ['key' => 'ip_kurztitel', 'label' => 'Kurztitel', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Kurztitel eintragen'],
            ['key' => 'ip_fachbereich_kostenstelle', 'label' => 'Fachbereich/Kostenstelle', 'group' => 'ip_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => ['1001 FB Bau'], 'description' => 'Auswählen aus Liste — Liste bisher nur mit dem Wert aus der Vorlage, im Verwaltungsbereich ergänzen.'],
            ['key' => 'ip_base_product', 'label' => 'Base-Product/Produktgruppe', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Artikelnummer wie in Enterprise geplant'],
            ['key' => 'ip_artikelnummer_hauptprodukt', 'label' => 'Artikelnummer des Hauptprodukts', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Artikelnummer des Hauptprodukts vierstellig (wird in den folgenden Tabellenblättern übernommen)'],
            ['key' => 'ip_al_update_neuauflage', 'label' => 'AL/Update/Neuauflage', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Nummer eintragen'],
            ['key' => 'ip_stand', 'label' => 'Stand', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Monat und Jahr'],
            ['key' => 'ip_art_der_pi', 'label' => 'Art der PI', 'group' => 'ip_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => ['Aktualisierung'], 'description' => 'Auswählen aus Liste — eigene Liste des InfoProdukts (der Lehrgang hat eine andere).'],
            ['key' => 'ip_aenderungen', 'label' => 'Bei Änderungs-PI, Art der Änderungen angeben', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Z. B. Preis, Titel, Herausgeber, Auflage'],
            ['key' => 'ip_produktpaket', 'label' => 'Produktpaket?', 'group' => 'ip_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => ['Nein'], 'description' => 'Auswählen aus Liste — Liste bisher nur mit dem Wert aus der Vorlage.'],
            ['key' => 'ip_besonderheiten_grunddaten', 'label' => 'Besonderheiten Grunddaten', 'group' => 'ip_grunddaten', 'type' => 'textarea', 'applies_to' => 'product', 'description' => 'Eintragen'],

            // ---- Blatt 2_Produktart_Standardvariante (je Ausgabe).
            ['key' => 'ip_titel_rechnung', 'label' => 'Titel Rechnung', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Haupttitel und ggf. Untertitel eintragen (erscheint als Titel auf der Rechnung)'],
            ['key' => 'ip_erklaerung', 'label' => 'Erklärung', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Kurzbezeichnung der Ausgabe, z. B. Standardausgabe'],
            ['key' => 'ip_forum_order', 'label' => 'ForumOrder', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_cost_unit', 'label' => 'Cost Unit', 'group' => 'ip_produktart', 'type' => 'integer', 'applies_to' => 'variant'],
            ['key' => 'ip_lieferintervall', 'label' => 'Lieferintervall', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_lieferung', 'label' => 'Lieferung', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_serie', 'label' => 'Serie', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_kundentyp', 'label' => 'Kundentyp', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => ['Business'], 'description' => 'Auswählen aus Liste — eigene Liste des InfoProdukts; der Lehrgang führt B2B/B2C.'],

            // ---- Blatt 3_Details (je Ausgabe).
            ['key' => 'ip_cos', 'label' => 'COS', 'group' => 'ip_details', 'type' => 'select', 'applies_to' => 'variant', 'options' => ['Ja', 'Nein']],
            ['key' => 'ip_pin_code', 'label' => 'Pin-Code', 'group' => 'ip_details', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_auslieferungsdatum', 'label' => 'Auslieferungsdatum', 'group' => 'ip_details', 'type' => 'date', 'applies_to' => 'variant'],
            ['key' => 'ip_erscheinungstermin_naechstes_update', 'label' => 'Erscheinungstermin nächstes Update', 'group' => 'ip_details', 'type' => 'date', 'applies_to' => 'variant'],
            ['key' => 'ip_ergaenzung_rechnungstext_cos', 'label' => 'Ergänzung Rechnungstext bei COS', 'group' => 'ip_details', 'type' => 'textarea', 'applies_to' => 'variant'],

            // ---- Blatt 5_Preiseingaben (je Ausgabe).
            ['key' => 'ip_mwst', 'label' => 'MwSt. auswählen', 'group' => 'ip_preiseingaben', 'type' => 'select', 'applies_to' => 'variant', 'options' => ['7 Standard'], 'description' => 'Auswählen aus Liste — Liste bisher nur mit dem Wert aus der Vorlage.'],
            ['key' => 'ip_versandkosten', 'label' => 'Versandkosten', 'group' => 'ip_preiseingaben', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_rechnungsintervall', 'label' => 'Rechnungsintervall', 'group' => 'ip_preiseingaben', 'type' => 'text', 'applies_to' => 'variant'],
        ];
    }

    /**
     * Grundprodukt LBW mit seinen zwei Ausgaben. Produktwerte aus Blatt
     * 1_Grunddaten, Variantenwerte aus 2_Produktart_Standardvariante,
     * 3_Details und 5_Preiseingaben.
     *
     * @param  Collection<string, ProductAttribute>  $shared
     * @param  array<string, ProductAttribute>  $own
     */
    private function seedProduct(ProductType $type, Collection $shared, array $own): void
    {
        $product = Product::query()->updateOrCreate(
            ['sku' => self::PRODUCT_SKU],
            [
                'product_type_id' => $type->id,
                'name' => self::PRODUCT_NAME,
                'description' => 'Grundprodukt LBW (Basisprodukt 1203) – Loseblattwerk mit Updates.',
                'sort_order' => 1,
            ],
        );

        $this->seedValues($product, $shared, $own, [
            'pi_versanddatum' => '2026-02-16',
            'pi_produktmanager' => 'Kempf, Celine',
            'pi_telefon' => '321',
            'pi_kundeninformation' => 'schriftliche Standard-Bestellbestätigung',
            'pi_geschaeftsfeld' => 'Information',
            'ip_kurztitel' => 'GEG',
            'ip_fachbereich_kostenstelle' => '1001 FB Bau',
            'ip_base_product' => '1203',
            'ip_artikelnummer_hauptprodukt' => '1203',
            'ip_al_update_neuauflage' => '97',
            'ip_stand' => 'März 2026',
            'ip_art_der_pi' => 'Aktualisierung',
            'ip_produktpaket' => 'Nein',
        ]);

        $common = [
            'ip_titel_rechnung' => 'Planung und Ausführung nach GEG- Energieberatung für nachhaltige Gebäude, rechnerischer Nachweis und praxisnahe Kommentierung',
            'ip_forum_order' => 'LL Updates 7 %',
            'ip_cost_unit' => 71,
            'ip_lieferintervall' => 'entfällt',
            'ip_lieferung' => 'Update',
            'ip_kundentyp' => 'Business',
            'ip_auslieferungsdatum' => '2026-02-26',
            'ip_erscheinungstermin_naechstes_update' => '2026-06-02',
            'ip_versandkosten' => 'entfällt',
            'ip_rechnungsintervall' => 'entfällt',
            'ip_mwst' => '7 Standard',
            'ip_ergaenzung_rechnungstext_cos' => 'Log-in zum zugehörigen Online-Anteil unter: www.desk.forum-verlag.com mit Ihren bestehenden Zugangsdaten (siehe Kap. "Onlinezugang")',
        ];

        foreach ($this->variants() as $index => $variantDefinition) {
            $variant = ProductVariant::query()->updateOrCreate(
                ['product_id' => $product->id, 'sku' => $variantDefinition['sku']],
                ['name' => $variantDefinition['name'], 'sort_order' => $index],
            );

            $this->seedValues($variant, $shared, $own, array_merge($common, $variantDefinition['values']));
        }
    }

    /**
     * @return array<int, array{sku: string, name: string, values: array<string, mixed>}>
     */
    private function variants(): array
    {
        return [
            [
                'sku' => '120397',
                'name' => 'Print-Ausgabe',
                'values' => [
                    'ip_erklaerung' => 'Standardausgabe',
                    'ip_cos' => 'Nein',
                    'pi_medienart' => 'analog',
                    'pi_vertriebstyp' => 'product',
                    'pi_preis_netto' => 117.88,
                    'pi_preis_brutto' => 126.13,
                ],
            ],
            [
                'sku' => '5120397',
                'name' => 'Premium-Ausgabe',
                'values' => [
                    'ip_erklaerung' => 'Premiumausgabe',
                    'ip_cos' => 'Ja',
                    'pi_medienart' => 'hybrid',
                    'pi_vertriebstyp' => 'product',
                    'pi_preis_netto' => 171.82,
                    'pi_preis_brutto' => 183.85,
                ],
            ],
        ];
    }

    /**
     * @param  Collection<string, ProductAttribute>  $shared
     * @param  array<string, ProductAttribute>  $own
     * @param  array<string, mixed>  $values
     */
    private function seedValues(Product|ProductVariant $target, Collection $shared, array $own, array $values): void
    {
        foreach ($values as $key => $value) {
            $attribute = $own[$key] ?? $shared[$key] ?? null;

            if ($attribute === null || $value === null || $value === []) {
                continue;
            }

            $target->attributeValues()->updateOrCreate(
                ['attribute_id' => $attribute->id],
                ['value' => $value],
            );
        }
    }
}
