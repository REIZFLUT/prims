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
 * Zweiter Basistyp neben der Veranstaltung: „Veröffentlichung" (früher
 * „InfoProdukt", Schlüssel `info_produkt`) — nach der echten Mappe
 * `120397_PI_AL.xlsx` (Vorlage Stand 11/2025; Grundprodukt LBW, Ausgaben
 * Print und Premium, Aktualisierung 97).
 *
 * Abbildung der Blätter:
 *
 *  - `1_Grunddaten` → Basisprodukt (Reiter „Grunddaten Produktinformation“).
 *  - `2_Produktart_Standardvariante`, `3_Details`, `5_Preisangaben` → je
 *    Ausgabe eine Variante. Das Grundprodukt (LBW, Buch, EDP …) gilt für alle
 *    Ausgaben und steht deshalb am Basisprodukt.
 *  - `4_Berechnung Preis` → Basisprodukt (Reiter „Berechnung Preis“). Laut
 *    Vorlage dient das Blatt nur der Berechnung, nicht der Preiseingabe in
 *    Forum Order; die Eingaben (Seitenpreis, Seitenzahl, Faktor,
 *    Zusatzservices) gehören aber zur PI.
 *  - Die versteckten Blätter `Listendateien`, `Listendateien Details` und
 *    `Listen_Grunddaten` liefern die Wertelisten (`lists()`).
 *
 * Felder, die die Vorlage per Formel bildet (Art.Nr., Titel Rechnung,
 * AL-Preis), werden als Werte gespeichert; die Regel steht im Ausfüllhinweis.
 *
 * Abgrenzung zur Veranstaltung: `SHARED` listet Felder, die es in beiden Typen gibt
 * (Schlüssel `pi_*`). Mit einem geteilten Attribut wandert seine Gruppe mit,
 * deshalb zeigt die Veröffentlichung auch einige Reiter der Veranstaltung, darin
 * aber nur
 * die geteilten Felder. Wertelisten geteilter Felder werden um die Werte des
 * Veröffentlichung ergänzt, nie gekürzt (`SHARED_OPTIONS`).
 *
 * Additiv und idempotent; ein Wert `null` in den Daten löscht einen früher
 * gespeicherten Wert:
 *
 *     php artisan db:seed --class=VeroeffentlichungSeeder
 */
class VeroeffentlichungSeeder extends Seeder
{
    private const PRODUCT_SKU = '1203';

    private const PRODUCT_NAME = 'LBW';

    /**
     * Felder, die es in beiden Basistypen gibt (Schlüssel der Veranstaltung).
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

    /**
     * Werte, die die Veröffentlichung in geteilten Auswahlfeldern zusätzlich braucht
     * (Blatt 2, Spalte „Geschäftsfeld“: Information, Education, Solution).
     *
     * @var array<string, array<int, string>>
     */
    private const SHARED_OPTIONS = [
        'pi_geschaeftsfeld' => ['Information', 'Education', 'Solution'],
    ];

    public function run(): void
    {
        $shared = ProductAttribute::query()->whereIn('key', self::SHARED)->get()->keyBy('key');

        if ($shared->count() < count(self::SHARED)) {
            $this->command?->warn('Geteilte Felder fehlen — VeranstaltungSeeder wird zuerst ausgeführt.');
            $this->call(VeranstaltungSeeder::class);

            $shared = ProductAttribute::query()->whereIn('key', self::SHARED)->get()->keyBy('key');
        }

        $this->extendSharedOptions($shared);

        // Früher hieß der Typ „InfoProdukt“ (`info_produkt`); ein vorhandener
        // wird umbenannt statt doppelt angelegt.
        $type = ProductType::query()->where('key', 'veroeffentlichung')->first()
            ?? ProductType::query()->where('key', 'info_produkt')->first()
            ?? new ProductType;

        $type->fill([
            'key' => 'veroeffentlichung',
            'label' => 'Veröffentlichung',
            'description' => 'Veröffentlichung (Loseblattwerk, Buch, EDP …) mit Ausgaben je Produktart; nach PI-Vorlage Stand 11/2025.',
            'sort_order' => 20,
        ])->save();

        $groups = $this->seedGroups();
        $own = $this->seedAttributes($groups);

        // Reiter: die eigenen fünf plus die Gruppen, in denen die geteilten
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
            'Veröffentlichung angelegt: %d Reiter, %d eigene Felder, %d geteilte Felder',
            count($groupIds),
            count($own),
            $shared->count(),
        ));
    }

    /**
     * Die eigenen Reiter, einer je Blatt der Vorlage.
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
            ['key' => 'ip_preisberechnung', 'label' => 'Berechnung Preis'],
            // Schlüssel bleibt aus Kompatibilität, das Blatt heißt „Preisangaben“.
            ['key' => 'ip_preiseingaben', 'label' => 'Preisangaben'],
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
                    'options' => $definition['type'] === 'table'
                        ? ['columns' => $definition['columns']]
                        : ($definition['options'] ?? null),
                    'unit' => $definition['unit'] ?? null,
                    'applies_to' => $definition['applies_to'],
                    'sort_order' => $index,
                ],
            );
        }

        return $attributes;
    }

    /**
     * Die Wertelisten aus den versteckten Blättern der Vorlage. Platzhalter
     * wie „Auswählen“ sind keine Werte und fehlen hier; Leerzeichen am Rand
     * sind entfernt.
     *
     * @return array<string, array<int, string>>
     */
    private function lists(): array
    {
        return [
            // Listen_Grunddaten!B2:B22
            'fachbereich' => [
                '1001 FB Bau', '1010 FB Bildung, Soziales, Gesundheit', '1015 Objekt QMP',
                '1017 Die PraxisAnleitung', '1051 Der Bauschaden', '1053 Der Bauleiter',
                '1056 Quartier', '1070 GEG Baupraxis', '1411 Brandschutzbeauftragter',
                '1900 Projects Information overall', '1901 Projects Information PP', '1910 VOMO',
                '3064 Der Hausmeister', '3068 Feuerwehr', '3075 Der Bauhofleiter',
                '3800 FB Wirtschaft und Verwaltung', '3810 Infobrief Datenschutz',
                '3820 GmbH Beratungsbriefe', '3888 Zoll Export Zeitschrift', '1939EDU Projects',
                '1071 EDU Events',
            ],
            // Listen_Grunddaten!C2:C6 (die Auswahl der Vorlage reicht nur bis C4)
            'art_der_pi' => ['Aktualisierung', 'Update', 'Liefer-/Neuauflagenservice', 'Änderungsmeldung', 'Neue Variante'],
            'ja_nein' => ['Ja', 'Nein'],
            // Listendateien!B2:B8
            'grundprodukt' => ['LBW', 'EDP', 'EDP Single', 'Magazin/Newsletter', 'Buch', 'Online Subscription', 'Formular'],
            // Listendateien!A2:A4
            'artikel' => ['Neuanlage', 'Neue Variante'],
            // Listendateien!C2:C8
            'produktart' => ['Print-Ausgabe', 'Premium-Ausgabe', 'Online-Ausgabe', 'E-Paper / Digitale Ausgabe', 'E-Book-/Digitale Ausgabe', 'Kombi-Paket', 'Standard-Ausgabe'],
            // Listendateien!D2:D8
            'rechnung_zusatz' => ['mit Lieferservice', 'mit Neuauflagenservice', 'Jahresbezug', 'Einzelheft', 'Studentenabonnement', 'auf CD/DVD', 'zum Download'],
            // Listendateien!F2:F19
            'forum_order' => [
                'Loose leaf 7 % (PT 1)', 'Loose leaf 7% (PT 1)', 'Online subscription 7% (PT 65)',
                'Forms 7% (PT 66)', 'Forms 19% (PT 2)', 'Online subscription 19 %',
                'Prod. Subscr. 7% (PT 65)', 'Books 7% (PT 3)', 'ebooks 7% (PT 62)',
                'Product sales 7 % (PT 49)', 'ps Mag 7% (PT 67)', 'EDP Product 7 % (PT 63)',
                'EDP Product 19 % (PT 6)', 'LL Updates 7 %', 'EDP Updates 7 %', 'EDP Updates 19 %',
                'Books Updates 7%', 'E-Books Updates 7%',
            ],
            // Listendateien!G2:G12 („auswählen“ ist Platzhalter)
            'lieferintervall' => ['entfällt', 'täglich', 'monatlich', 'alle 2 Monate', 'alle 3 Monate', 'alle 4 Monate', 'alle 6 Monate', 'alle 9 Monate', 'alle 12 Monate', 'nach Bedarf'],
            // Listendateien!H2:H5
            'lieferung' => ['entfällt', 'Abo ohne Lieferung', 'Start mit aktueller Ausgabe', 'Start mit nächster Ausgabe'],
            // Listendateien!I2:I4
            'serie' => ['Update', 'Subscription', 'No series'],
            // Listendateien!K2:K3
            'kundenart' => ['Business', 'Consumer'],
            // Listendateien Details!F2:F3, D2:D3, E2:E4
            'mwst' => ['7', '19'],
            'versandkosten' => ['Standard', 'Versandkostenfrei'],
            'rechnungsintervall' => ['jährlich', 'monatlich', 'entfällt'],
        ];
    }

    /**
     * Ein Feld je Zeile bzw. Spalte der Blätter. `applies_to = product` für
     * Grunddaten und Preisberechnung, `variant` für die Blätter je Ausgabe.
     *
     * @return array<int, array<string, mixed>>
     */
    private function attributeDefinitions(): array
    {
        $lists = $this->lists();

        return [
            // ---- Blatt 1_Grunddaten (Basisprodukt). Versanddatum, Produktmanager,
            // Telefon, Kundeninformation und die KDS-Felder sind geteilt.
            ['key' => 'ip_kurztitel', 'label' => 'Kurztitel', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Kurztitel eintragen'],
            ['key' => 'ip_fachbereich_kostenstelle', 'label' => 'Fachbereich/Kostenstelle', 'group' => 'ip_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['fachbereich'], 'description' => 'Auswählen aus Liste'],
            ['key' => 'ip_base_product', 'label' => 'Base-Product/Produktgruppe', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Artikelnummer wie in Enterprise geplant'],
            ['key' => 'ip_artikelnummer_hauptprodukt', 'label' => 'Artikelnummer des Hauptprodukts', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Vierstellig; wird für die Artikelnummern der Ausgaben übernommen. Update-Nr. nicht dazusetzen!'],
            ['key' => 'ip_al_update_neuauflage', 'label' => 'AL/Update/Neuauflage', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Nummer eintragen'],
            ['key' => 'ip_stand', 'label' => 'Stand', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Monat und Jahr'],
            ['key' => 'ip_titel_auf_rechnung', 'label' => 'Titel auf der Rechnung', 'group' => 'ip_grunddaten', 'type' => 'textarea', 'applies_to' => 'product', 'description' => 'Haupttitel und ggf. Untertitel eintragen (erscheint als Titel auf der Rechnung)'],
            ['key' => 'ip_art_der_pi', 'label' => 'Art der PI', 'group' => 'ip_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['art_der_pi'], 'description' => 'Auswählen aus Liste'],
            ['key' => 'ip_aenderungen', 'label' => 'Bei Änderungs-PI, Art der Änderungen angeben', 'group' => 'ip_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Z. B. Preis, Titel, Herausgeber, Auflage'],
            ['key' => 'ip_produktpaket', 'label' => 'Produktpaket?', 'group' => 'ip_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['ja_nein'], 'description' => 'Auswählen aus Liste'],
            ['key' => 'ip_besonderheiten_grunddaten', 'label' => 'Besonderheiten Grunddaten', 'group' => 'ip_grunddaten', 'type' => 'textarea', 'applies_to' => 'product', 'description' => 'Eintragen'],

            // ---- Blatt 2_Produktart_Standardvariante. Geschäftsfeld, Mediatype
            // und Vertriebstyp sind geteilt (Reiter „Klassifizierung“).
            ['key' => 'ip_grundprodukt', 'label' => 'Grundprodukt', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['grundprodukt'], 'description' => 'Gilt für alle Ausgaben des Produkts.'],
            ['key' => 'ip_artikel', 'label' => 'Artikel', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['artikel'], 'description' => 'Leer lassen, wenn die Ausgabe weder neu angelegt noch als neue Variante geführt wird.'],
            ['key' => 'ip_produktart_ausgabe', 'label' => 'Produktart', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['produktart']],
            ['key' => 'ip_rechnung_zusatz', 'label' => 'Spezielle Angaben auf der Rechnung', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['rechnung_zusatz'], 'description' => 'Zusatz hinter der Produktart im Rechnungstitel.'],
            ['key' => 'ip_erklaerung', 'label' => 'Erklärung', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Kurzbezeichnung der Ausgabe, z. B. Standardausgabe'],
            ['key' => 'ip_forum_order', 'label' => 'ForumOrder', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['forum_order']],
            ['key' => 'ip_cost_unit', 'label' => 'Cost Unit', 'group' => 'ip_produktart', 'type' => 'integer', 'applies_to' => 'variant'],
            ['key' => 'ip_artikelnummer', 'label' => 'Art.Nr.', 'group' => 'ip_produktart', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Artikelnummer des Hauptprodukts, je nach Ausgabe mit Präfix (z. B. 5 für Premium). Mit AL/Update/Neuauflage ergibt sie die Artikel-Nr. für die Produktanlage (= SKU der Variante).'],
            ['key' => 'ip_variante_nr', 'label' => 'Variante', 'group' => 'ip_produktart', 'type' => 'integer', 'applies_to' => 'variant'],
            ['key' => 'ip_titel_rechnung', 'label' => 'Titel Rechnung', 'group' => 'ip_produktart', 'type' => 'textarea', 'applies_to' => 'variant', 'description' => 'Titel auf der Rechnung – Produktart + Zusatz, Stand (Monat Jahr); in der Vorlage per Formel gebildet.'],
            ['key' => 'ip_lieferintervall', 'label' => 'Lieferintervall', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['lieferintervall']],
            ['key' => 'ip_lieferung', 'label' => 'Lieferung', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['lieferung']],
            ['key' => 'ip_serie', 'label' => 'Serie', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['serie']],
            ['key' => 'ip_kundentyp', 'label' => 'Kundenart', 'group' => 'ip_produktart', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['kundenart'], 'description' => 'Eigene Liste der Veröffentlichung; die Veranstaltung führt B2B/B2C.'],
            ['key' => 'ip_besonderheit_ausgabe', 'label' => 'Besonderheit', 'group' => 'ip_produktart', 'type' => 'textarea', 'applies_to' => 'variant'],

            // ---- Blatt 3_Details (je Ausgabe).
            ['key' => 'ip_cos', 'label' => 'COS', 'group' => 'ip_details', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['ja_nein']],
            ['key' => 'ip_pin_code', 'label' => 'Pin-Code', 'group' => 'ip_details', 'type' => 'text', 'applies_to' => 'variant'],
            ['key' => 'ip_auslieferungsdatum', 'label' => 'Auslieferungsdatum', 'group' => 'ip_details', 'type' => 'date', 'applies_to' => 'variant'],
            ['key' => 'ip_erscheinungstermin_naechstes_update', 'label' => 'Erscheinungstermin nächstes Update', 'group' => 'ip_details', 'type' => 'date', 'applies_to' => 'variant'],
            ['key' => 'ip_ergaenzung_rechnungstext_cos', 'label' => 'Ergänzung Rechnungstext bei COS', 'group' => 'ip_details', 'type' => 'textarea', 'applies_to' => 'variant', 'description' => 'Nur bei COS = Ja.'],

            // ---- Blatt 4_Berechnung Preis (Basisprodukt).
            ['key' => 'ip_seitenpreis', 'label' => 'Seitenpreis', 'group' => 'ip_preisberechnung', 'type' => 'decimal', 'unit' => '€', 'applies_to' => 'product', 'description' => 'Aktualisierung: Preis je Seite. Das Blatt dient nur der Berechnung, nicht der Preiseingabe in Forum Order.'],
            ['key' => 'ip_seitenzahl', 'label' => 'Seitenzahl', 'group' => 'ip_preisberechnung', 'type' => 'integer', 'applies_to' => 'product', 'description' => 'Aktualisierung: Seiten der Lieferung'],
            ['key' => 'ip_al_preis', 'label' => 'AL-Preis', 'group' => 'ip_preisberechnung', 'type' => 'decimal', 'unit' => '€', 'applies_to' => 'product', 'description' => 'Seitenpreis × Seitenzahl'],
            ['key' => 'ip_update_pauschale', 'label' => 'Update-Pauschale', 'group' => 'ip_preisberechnung', 'type' => 'decimal', 'unit' => '€', 'applies_to' => 'product', 'description' => 'Update: Pauschale; gilt, wenn kein AL-Preis berechnet ist.'],
            ['key' => 'ip_premium_faktor', 'label' => 'Premium-Faktor', 'group' => 'ip_preisberechnung', 'type' => 'decimal', 'applies_to' => 'product', 'description' => 'Nettopreis der Premiumausgabe = Nettopreis der Standardausgabe × Faktor'],
            ['key' => 'ip_zusatzservices', 'label' => 'Zusatzservices', 'group' => 'ip_preisberechnung', 'type' => 'table', 'applies_to' => 'product', 'description' => 'Gebuchte Zusatzservices werden auf den Nettopreis beider Ausgaben aufgeschlagen.', 'columns' => [
                ['key' => 'service', 'label' => 'Zusatzservice', 'type' => 'text'],
                ['key' => 'gebucht', 'label' => 'Gebucht', 'type' => 'select', 'options' => $lists['ja_nein']],
                ['key' => 'preis', 'label' => 'Preis', 'type' => 'decimal', 'unit' => '€'],
            ]],

            // ---- Blatt 5_Preisangaben (je Ausgabe). Preis netto/brutto sind geteilt.
            ['key' => 'ip_mwst', 'label' => 'MwSt. auswählen', 'group' => 'ip_preiseingaben', 'type' => 'select', 'unit' => '%', 'applies_to' => 'variant', 'options' => $lists['mwst']],
            ['key' => 'ip_versandkosten', 'label' => 'Versandkosten', 'group' => 'ip_preiseingaben', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['versandkosten']],
            ['key' => 'ip_rechnungsintervall', 'label' => 'Rechnungsintervall', 'group' => 'ip_preiseingaben', 'type' => 'select', 'applies_to' => 'variant', 'options' => $lists['rechnungsintervall']],
        ];
    }

    /**
     * Geteilte Auswahlfelder um die Werte der Veröffentlichung ergänzen – die
     * Liste der Veranstaltung bleibt dabei vollständig erhalten.
     *
     * @param  Collection<string, ProductAttribute>  $shared
     */
    private function extendSharedOptions(Collection $shared): void
    {
        foreach (self::SHARED_OPTIONS as $key => $options) {
            $attribute = $shared[$key] ?? null;

            if ($attribute === null) {
                continue;
            }

            $merged = array_values(array_unique(array_merge($attribute->options ?? [], $options)));

            if ($merged !== ($attribute->options ?? [])) {
                $attribute->update(['options' => $merged]);
            }
        }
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

        $title = 'Planung und Ausführung nach GEG - Energieberatung für nachhaltige Gebäude, rechnerischer Nachweis und praxisnahe Kommentierung';

        $this->seedValues($product, $shared, $own, [
            // 1_Grunddaten
            'pi_versanddatum' => '2026-02-16',
            'pi_produktmanager' => 'Kempf, Celine',
            'pi_telefon' => '321',
            'pi_kundeninformation' => 'schriftliche Standard-Bestellbestätigung',
            'ip_kurztitel' => 'GEG',
            'ip_fachbereich_kostenstelle' => '1001 FB Bau',
            'ip_base_product' => '1203',
            'ip_artikelnummer_hauptprodukt' => '1203',
            'ip_al_update_neuauflage' => '97',
            'ip_stand' => 'März 2026',
            'ip_titel_auf_rechnung' => $title,
            'ip_art_der_pi' => 'Aktualisierung',
            'ip_produktpaket' => 'Nein',
            // 2_Produktart_Standardvariante (für alle Ausgaben gleich)
            'ip_grundprodukt' => 'LBW',
            'pi_geschaeftsfeld' => 'Information',
            // 4_Berechnung Preis
            'ip_seitenpreis' => 0.58,
            'ip_seitenzahl' => 186,
            'ip_al_preis' => 107.88,
            'ip_premium_faktor' => 1.5,
            'ip_zusatzservices' => [
                ['service' => 'VOMO', 'gebucht' => 'Ja', 'preis' => 5],
                ['service' => 'Fachtutorial', 'gebucht' => 'Ja', 'preis' => 5],
                ['service' => 'Zusatzservice X', 'gebucht' => 'Nein', 'preis' => 0],
            ],
        ]);

        $common = [
            'ip_forum_order' => 'LL Updates 7 %',
            'ip_cost_unit' => 71,
            'ip_variante_nr' => 1,
            'ip_lieferintervall' => 'entfällt',
            'ip_lieferung' => 'entfällt',
            'ip_serie' => 'Update',
            'ip_kundentyp' => 'Business',
            'pi_vertriebstyp' => 'product',
            'ip_auslieferungsdatum' => '2026-02-26',
            'ip_erscheinungstermin_naechstes_update' => '2026-06-02',
            'ip_mwst' => '7',
            'ip_versandkosten' => 'Standard',
            'ip_rechnungsintervall' => 'entfällt',
        ];

        foreach ($this->variants() as $index => $variantDefinition) {
            $variant = ProductVariant::query()->updateOrCreate(
                ['product_id' => $product->id, 'sku' => $variantDefinition['sku']],
                ['name' => $variantDefinition['name'], 'sort_order' => $index],
            );

            $this->seedValues($variant, $shared, $own, array_merge($common, $variantDefinition['values'], [
                'ip_titel_rechnung' => "{$title} - {$variantDefinition['name']}, Stand März 2026",
            ]));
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
                    'ip_produktart_ausgabe' => 'Print-Ausgabe',
                    'ip_erklaerung' => 'Standardausgabe',
                    'ip_artikelnummer' => '1203',
                    'ip_cos' => 'Nein',
                    // Ohne COS kein Zusatz im Rechnungstext (früher fälschlich gesetzt).
                    'ip_ergaenzung_rechnungstext_cos' => null,
                    'pi_medienart' => 'analog',
                    'pi_preis_netto' => 117.88,
                    'pi_preis_brutto' => 126.13,
                ],
            ],
            [
                'sku' => '5120397',
                'name' => 'Premium-Ausgabe',
                'values' => [
                    'ip_produktart_ausgabe' => 'Premium-Ausgabe',
                    'ip_erklaerung' => 'Premiumausgabe',
                    'ip_artikelnummer' => '51203',
                    'ip_cos' => 'Ja',
                    'ip_ergaenzung_rechnungstext_cos' => 'Login zum zugehörigen Online-Anteil unter: www.desk.forum-verlag.com mit Ihren bestehenden Zugangsdaten (siehe Kap. "Onlinezugang")',
                    'pi_medienart' => 'hybrid',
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

            if ($attribute === null) {
                continue;
            }

            if ($value === null || $value === []) {
                $target->attributeValues()->where('attribute_id', $attribute->id)->delete();

                continue;
            }

            $target->attributeValues()->updateOrCreate(
                ['attribute_id' => $attribute->id],
                ['value' => $value],
            );
        }
    }
}
