<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use App\Models\ProductType;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;

/**
 * Vorlage aus ArchStudio nachgebildet: dort legt `ProductSeeder` die globalen
 * Produkt-Definitionen des Verlags an (Produktinformation = PI, aus der
 * Excel-Vorlage) und füllt die erste echte PI als Daten — das Basisprodukt
 * 79450 „Lehrgang Bauhofleitung" mit seiner Variante 79450036.
 *
 * In PRIMS kommen zwei Dinge dazu bzw. fallen weg:
 *
 *  - Es gibt keinen Projektbezug: das Produkt hängt an keinem Projekt, sondern
 *    an einem **Basistyp**. Die PI wird deshalb als Typ `veranstaltung`
 *    (früher `lehrgang`) angelegt;
 *    alle sieben Reiter und alle Attribute gehören zu diesem Typ.
 *  - Die Zuordnung Typ → Gruppen → Attribute schreibt der Seeder mit (die
 *    Oberfläche würde Attribute ohne zugeordnete Gruppe stillschweigend
 *    verwerfen, siehe docs/plan-produkte.md).
 *
 * Bewusst **additiv**: es wird nur per `key` bzw. `sku` aktualisiert, nichts
 * gelöscht (ArchStudio räumt dort veraltete Definitionen weg — hier wäre das
 * gefährlich, weil PRIMS globale Bestandsdaten hat). Mehrfaches Ausführen ist
 * damit unschädlich:
 *
 *     php artisan db:seed --class=VeranstaltungSeeder
 */
class VeranstaltungSeeder extends Seeder
{
    private const PRODUCT_SKU = '79450';

    private const PRODUCT_NAME = '79450 Lehrgang Bauhofleitung';

    private const VARIANT_SKU = '79450036';

    public function run(): void
    {
        // Früher hieß der Typ „Lehrgang“ (`lehrgang`); ein vorhandener wird
        // umbenannt statt doppelt angelegt.
        $type = ProductType::query()->where('key', 'veranstaltung')->first()
            ?? ProductType::query()->where('key', 'lehrgang')->first()
            ?? new ProductType;

        $type->fill([
            'key' => 'veranstaltung',
            'label' => 'Veranstaltung',
            'description' => 'Veranstaltung wie Lehrgang oder Seminar, mit Terminen (Produktinformation des Verlags).',
            'sort_order' => 10,
        ])->save();

        $groups = $this->seedGroups();
        $attributes = $this->seedAttributes($groups);

        $this->assignToType($type, $groups, $attributes);
        $this->seedProductInformation($type, $attributes);

        $this->command?->info(sprintf(
            'Veranstaltung angelegt: Typ %s, %d Gruppen, %d Attribute, Produkt %s mit Variante %s',
            $type->label,
            count($groups),
            count($attributes),
            self::PRODUCT_SKU,
            self::VARIANT_SKU,
        ));
    }

    /**
     * Die Reiter der Produktmaske.
     *
     * @return array<string, ProductAttributeGroup>
     */
    private function seedGroups(): array
    {
        $groups = [];

        foreach ($this->groupDefinitions() as $index => $label) {
            $groups[$this->groupKey($index)] = ProductAttributeGroup::query()->updateOrCreate(
                ['key' => $this->groupKey($index)],
                ['label' => $label, 'sort_order' => $index],
            );
        }

        return $groups;
    }

    /**
     * Die Schlüssel der Reiter, in der Reihenfolge aus ArchStudio.
     *
     * @return array<int, string>
     */
    private function groupKeys(): array
    {
        return ['pi_kopf', 'pi_grunddaten', 'pi_klassifizierung', 'pi_abwicklung', 'pi_veranstaltung', 'pi_preis', 'pi_besonderheiten'];
    }

    private function groupKey(int $index): string
    {
        return $this->groupKeys()[$index];
    }

    /**
     * @return array<int, string>
     */
    private function groupDefinitions(): array
    {
        return ['PI-Kopfdaten', 'Grunddaten', 'Klassifizierung', 'Abwicklung & Freigabe', 'Veranstaltung', 'Preis & Anmeldung', 'Besonderheiten'];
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
                        : $this->mergedOptions($definition),
                    'unit' => $definition['unit'] ?? null,
                    'applies_to' => $definition['applies_to'],
                    'sort_order' => $index,
                ],
            );
        }

        return $attributes;
    }

    /**
     * Auswahllisten werden ergänzt, nicht ersetzt: Ein anderer Basistyp (z. B.
     * die Veröffentlichung) kann geteilten Feldern eigene Werte hinzugefügt haben,
     * die ein erneuter Lauf nicht wegnehmen darf.
     *
     * @param  array<string, mixed>  $definition
     * @return array<int, string>|null
     */
    private function mergedOptions(array $definition): ?array
    {
        $options = $definition['options'] ?? null;

        if (! in_array($definition['type'], ['select', 'multiselect'], true) || $options === null) {
            return $options;
        }

        $existing = ProductAttribute::query()->where('key', $definition['key'])->value('options');
        $existing = is_string($existing) ? json_decode($existing, true) : $existing;

        return array_values(array_unique(array_merge($options, is_array($existing) ? $existing : [])));
    }

    /**
     * Das definierte Set des Basistyps: alle Reiter und alle Attribute.
     *
     * @param  array<string, ProductAttributeGroup>  $groups
     * @param  array<string, ProductAttribute>  $attributes
     */
    private function assignToType(ProductType $type, array $groups, array $attributes): void
    {
        $type->groups()->sync(array_map(fn (ProductAttributeGroup $group) => $group->id, array_values($groups)));

        // Die Serverregel verlangt, dass die Gruppe des Attributs ebenfalls am
        // Typ hängt — hier ist das für alle erfüllt.
        $type->attributes()->sync(array_map(fn (ProductAttribute $attribute) => $attribute->id, array_values($attributes)));
    }

    /**
     * Die PI „Positive_PI_digital" zum Basisprodukt 79450 mit ihrer Variante
     * 79450036 — Werte eins zu eins aus der Vorlage.
     *
     * @param  array<string, ProductAttribute>  $attributes
     */
    private function seedProductInformation(ProductType $type, array $attributes): void
    {
        $product = Product::query()->updateOrCreate(
            ['sku' => self::PRODUCT_SKU],
            [
                'product_type_id' => $type->id,
                'name' => self::PRODUCT_NAME,
                'description' => 'Basisprodukt 79450 – Grunddaten der Produktinformation.',
                'sort_order' => 0,
            ],
        );

        $this->seedValues($product, $attributes, [
            'pi_versanddatum' => '2026-01-15',
            'pi_produktmanager' => 'Mayer, Sonja / Gunzl, Helena',
            'pi_telefon' => '517/340',
            'pi_art' => 'Positive Produktentscheidung',
            'pi_aenderungsart' => 'Achtung Preisänderung ab 2025',
            'pi_titel' => 'Lehrgang zur Bauhofleitung',
            'pi_event_typ' => 'Online-Live-Lehrgang',
            'pi_mwst' => 'Standard: zzgl. 19% MwSt.',
            'pi_fachbereich' => '3075 - Bauhofleiter',
            'pi_basisprodukt' => 'Kommunale Fachmagazine',
            'pi_produktart' => 'CU 7 - seminars product',
            'pi_artikelgruppe' => '79450',
            'pi_land' => 'Deutschland',
            'pi_geschaeftsfeld' => 'Information',
            'pi_kundentyp' => 'B2B',
            'pi_medienart' => 'digital',
            'pi_vertriebstyp' => 'service',
            'pi_kundeninformation' => 'schriftliche Standard-Bestellbestätigung',
            'pi_lms_kurs' => 'ja - mit COS',
            'pi_rechnungsabgrenzung' => 'Single fulfillment date',
        ]);

        $variant = ProductVariant::query()->updateOrCreate(
            ['product_id' => $product->id, 'sku' => self::VARIANT_SKU],
            ['name' => self::VARIANT_SKU, 'sort_order' => 0],
        );

        $this->seedValues($variant, $attributes, [
            'pi_produktnummer' => self::VARIANT_SKU,
            'pi_rechnungsbezeichnung' => 'Lehrgang zur Bauhofleitung',
            'pi_zeitraum_von' => '2025-09-01',
            'pi_zeitraum_bis' => '2025-09-05',
            'pi_termine' => [
                ['bezeichnung' => 'Tag 1', 'datum' => '2025-09-01', 'uhrzeit_von' => '09:00', 'uhrzeit_bis' => '17:00', 'ort' => 'online', 'referent' => 'Tobias Wilms / Gisbert Jacobs'],
                ['bezeichnung' => 'Tag 2', 'datum' => '2025-09-02', 'uhrzeit_von' => '09:00', 'uhrzeit_bis' => '17:00', 'ort' => 'online', 'referent' => 'Tobias Wilms / Gisbert Jacobs'],
                ['bezeichnung' => 'Tag 3', 'datum' => '2025-09-03', 'uhrzeit_von' => '09:00', 'uhrzeit_bis' => '17:00', 'ort' => 'online', 'referent' => 'Tobias Oest'],
                ['bezeichnung' => 'Tag 4', 'datum' => '2025-09-04', 'uhrzeit_von' => '09:00', 'uhrzeit_bis' => '17:00', 'ort' => 'online', 'referent' => 'Kirstin Vogel'],
                ['bezeichnung' => 'Tag 5', 'datum' => '2025-09-05', 'uhrzeit_von' => '09:00', 'uhrzeit_bis' => '12:30', 'ort' => 'online', 'referent' => 'Kirstin Vogel'],
            ],
            'pi_preis_netto' => 2195,
            'pi_preis_brutto' => 2612.05,
            'pi_anmeldeschluss' => '2025-08-31',
            'pi_downloadcode' => 'COS-Schnittstelle',
            'pi_tn_min' => 10,
            'pi_tn_max' => 20,
            // In der Excel-Vorlage angekreuzt, obwohl die Abgrenzung
            // „Single fulfillment date" ist – eins zu eins übernommen.
            'pi_abgrenzung_monate_jahr2' => ['Feb'],
            'pi_versand_unterlagen' => '2025-02-17',
            'pi_lms_ende' => '2025-03-25',
            'pi_sonstige_besonderheiten' => '79450037 kann von der 79450036 dupliziert werden.',
            'pi_lms_bestandteile' => [
                ['bezeichnung' => 'Intro und Überblick', 'art' => 'Modul', 'format' => 'Allgemeine Kursinformationen', 'freischaltung_am' => '2025-08-25', 'freischaltung_relativ' => -7, 'probelektion' => 'nein'],
                ['bezeichnung' => 'Teilnahmeunterlagen', 'art' => 'Modul', 'format' => 'Unterlagen', 'freischaltung_am' => '2025-08-27', 'freischaltung_relativ' => -5, 'probelektion' => 'nein'],
                ['bezeichnung' => 'Abschlussprüfung', 'art' => 'Modul', 'format' => 'Hinweise zum Abschlusstest', 'freischaltung_am' => '2025-09-05', 'freischaltung_relativ' => 4, 'probelektion' => 'nein'],
                ['bezeichnung' => 'Teilnahmenachweis', 'art' => 'Modul', 'freischaltung_am' => '2025-09-05', 'freischaltung_relativ' => 4],
            ],
        ]);
    }

    /**
     * @param  array<string, ProductAttribute>  $attributes
     * @param  array<string, mixed>  $values
     */
    private function seedValues(Product|ProductVariant $target, array $attributes, array $values): void
    {
        foreach ($values as $key => $value) {
            if (! isset($attributes[$key]) || $value === null || $value === []) {
                continue;
            }

            $target->attributeValues()->updateOrCreate(
                ['attribute_id' => $attributes[$key]->id],
                ['value' => $value],
            );
        }
    }

    /**
     * Die Auswahllisten aus dem Blatt „Listen Grunddaten", wörtlich übernommen.
     *
     * @return array<string, array<int, string>>
     */
    private function lists(): array
    {
        return [
            'event_typ' => [
                'Seminar', 'Online-Live-Seminar', 'Lehrgang', 'Online-Live-Lehrgang',
                'Tagung / Kongress', 'Online-Live-Tagung/Kongress', 'E-Learning', 'Schriftlich',
                'Inhouse-Präsenztraining', 'Inhouse-Online-Live-Training', 'Inhouse-E-Learning',
                'E-Mail-Seminar',
            ],
            'produktart' => [
                'CU 7 - seminars product', 'CU 31 - seminars adverstising', 'CU 34 - events advertising',
                'CU 55 - events product', 'CU 61 - inhouse trainings', 'CU 69 - training subscription',
            ],
            'fachbereich' => [
                '1001 - Bau', '1006 - Öffentliche Verwaltung', '1010 - Bildung,Soziales & Gesundheit',
                '1015 - QM Praxis Pflege', '1017 - Die Praxisanleitung', '1042 - Edu Inhouse Trainings',
                '1051 - Der Bauschaden', '1053 - Der Bauleiter', '1056 - Quartier', '1070 - EnEV im Bestand',
                '1071 - Edu Events', '1073 - Edu Trainings', '1400 - Arbeitsschutz und Technik',
                '1900 - Projects Information', '1939 - Edu Projects', '3064 - ÖV Der Hausmeister',
                '3068 - Feuerwehr', '3075 - Bauhofleiter', '3800 - Wirtschaft und Personal',
                '3820 - GmbH Briefe', '3888 - Zoll Export Zeitschrift',
            ],
            'mwst' => [
                'Standard: zzgl. 19% MwSt.',
                'Sonderfall: … % (zugelassen nach Klärung mit VL und Buchhaltung)',
            ],
            'pi_art' => [
                'Test', 'Positive Produktentscheidung', 'negative Produktentscheidung',
                'Folgetermin-Check', 'Folgetermin-Zusage', 'Folgetermin-Absage', 'Änderungsmeldung',
                'Stilllegung - Artikel komplett', 'Inhouse-Zusage',
            ],
            'kundentyp' => ['B2B', 'B2C'],
            'geschaeftsfeld' => ['Information', 'Education', 'Entertainment'],
            'medienart' => ['digital', 'analog', 'hybrid'],
            'vertriebstyp' => ['service', 'product', 'advertisement/sponsorship'],
            'kundeninformation' => [
                'schriftliche Standard-Bestellbestätigung', 'individuelle Bestellbestätigung',
                'Standard-Absageschreiben', 'individuelles Absageschreiben', 'Anruf aus dem TM',
                'Anruf aus dem PM', 'keine weitere Nachricht', 'entfällt',
            ],
            'lms_kurs' => ['ja - mit COS', 'ja - ohne COS', 'keinen Kurs anlegen'],
            'rechnungsabgrenzung' => [
                'Single fulfillment date', 'Period', 'Various month with delivery or service',
            ],
            'monate' => ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
        ];
    }

    /**
     * Ein Eintrag je Feld der PI. `description` ist der Ausfüllhinweis aus der
     * Vorlage; Hinweise, die nur „Auswählen aus Liste" sagten, entfallen, weil
     * die Auswahlliste selbst schon die Liste ist.
     *
     * @return array<int, array<string, mixed>>
     */
    private function attributeDefinitions(): array
    {
        $lists = $this->lists();

        return [
            // Grunddaten-Blatt, Kopf: wer hat die PI wann und warum verschickt.
            ['key' => 'pi_versanddatum', 'label' => 'Versanddatum', 'group' => 'pi_kopf', 'type' => 'date', 'applies_to' => 'product'],
            ['key' => 'pi_produktmanager', 'label' => 'Zuständiger Produktmanager', 'group' => 'pi_kopf', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Nachname, Vorname'],
            ['key' => 'pi_telefon', 'label' => 'Telefonnummer', 'group' => 'pi_kopf', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Durchwahl'],
            ['key' => 'pi_art', 'label' => 'Art der PI', 'group' => 'pi_kopf', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['pi_art'], 'description' => 'Anlass der PI. Bei Inhouse-Veranstaltungen zusätzlich die Inhouse-Angaben beachten.'],
            ['key' => 'pi_aenderungsart', 'label' => 'Art der Änderung', 'group' => 'pi_kopf', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Nur bei Änderungs-PI, z. B. Preis, Ort, Referent, Uhrzeit'],

            // Grunddaten-Blatt: das 5-stellige Basisprodukt.
            ['key' => 'pi_titel', 'label' => 'Titel (Zertifikat und Rechnung)', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Vollständiger, offizieller Haupttitel – ohne Ort, Datum und Untertitel.'],
            ['key' => 'pi_untertitel', 'label' => 'Untertitel', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Zweiter Bestandteil des Rechnungstextes.'],
            ['key' => 'pi_event_typ', 'label' => 'Veranstaltungsart / Event-Type', 'group' => 'pi_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['event_typ']],
            ['key' => 'pi_mwst', 'label' => 'Mehrwertsteuersatz', 'group' => 'pi_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['mwst']],
            ['key' => 'pi_mwst_abweichend', 'label' => 'Mehrwertsteuersatz abweichend', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Abweichungen vom Standardsatz nur nach Absprache mit FL und Buchhaltung.'],
            ['key' => 'pi_fachbereich', 'label' => 'Fachbereich', 'group' => 'pi_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['fachbereich'], 'description' => 'Kostenstelle'],
            ['key' => 'pi_basisprodukt', 'label' => 'Basis-Produkt (F/Enterprise)', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => '5-stellige Produktnummer aus Forum Enterprise. Bei Neuprodukten oder ausgehenden Nummern vorab eine neue Nummer anlegen.'],
            ['key' => 'pi_produktart', 'label' => 'Produktart', 'group' => 'pi_grunddaten', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['produktart'], 'description' => 'Die Produktart, auf die die Umsätze in Forum Enterprise gebucht werden.'],
            ['key' => 'pi_artikelgruppe', 'label' => 'Artikelgruppe', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Im Standardfall die 5-stellige Produktnummer.'],
            ['key' => 'pi_artikelgruppe_abweichend', 'label' => 'Artikelgruppe abweichend', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Nur ausfüllen, wenn das Produkt einer anderen Produktgruppe zuzuordnen ist.'],
            ['key' => 'pi_land', 'label' => 'Land', 'group' => 'pi_grunddaten', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Standard: Deutschland'],

            // Grunddaten-Blatt: die vier Attribute aus dem Wegweiser.
            ['key' => 'pi_geschaeftsfeld', 'label' => 'Geschäftsfeld', 'group' => 'pi_klassifizierung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['geschaeftsfeld']],
            ['key' => 'pi_kundentyp', 'label' => 'Kunde', 'group' => 'pi_klassifizierung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['kundentyp']],
            ['key' => 'pi_medienart', 'label' => 'Medienart', 'group' => 'pi_klassifizierung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['medienart'], 'description' => 'Bei hybriden Lernformaten bestimmt der überwiegende Lernweg die Medienart.'],
            ['key' => 'pi_vertriebstyp', 'label' => 'Vertriebstyp', 'group' => 'pi_klassifizierung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['vertriebstyp'], 'description' => 'Produkt = Produktverkaufserlöse, Anzeige = Anzeigenerlöse.'],

            // Grunddaten-Blatt: Abwicklung und Freigabevermerke des KDS.
            ['key' => 'pi_kundeninformation', 'label' => 'Kundeninformation', 'group' => 'pi_abwicklung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['kundeninformation'], 'description' => 'Wie die Kunden bei positiver oder negativer Produktentscheidung benachrichtigt werden.'],
            ['key' => 'pi_lms_kurs', 'label' => 'Kurs im LMS anlegen (COS)', 'group' => 'pi_abwicklung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['lms_kurs'], 'description' => '„mit COS", wenn die Bestellabwicklung automatisiert über F/O gesteuert wird.'],
            ['key' => 'pi_rechnungsabgrenzung', 'label' => 'Rechnungsabgrenzung', 'group' => 'pi_abwicklung', 'type' => 'select', 'applies_to' => 'product', 'options' => $lists['rechnungsabgrenzung'], 'description' => 'Wenn nicht „Single fulfillment date": zusätzlich im Reiter „Besonderheiten" die betroffenen Monate ankreuzen.'],
            ['key' => 'pi_erfasst_von', 'label' => 'PI erfasst von / am', 'group' => 'pi_abwicklung', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Wird vom KDS eingetragen.'],
            ['key' => 'pi_geprueft_von', 'label' => 'Produktanlage geprüft von / am', 'group' => 'pi_abwicklung', 'type' => 'text', 'applies_to' => 'product', 'description' => 'Wird vom KDS eingetragen.'],

            // Details-Blatt: die 8-stellige Produktnummer = eine Variante.
            ['key' => 'pi_produktnummer', 'label' => '8-stellige Produktnr.', 'group' => 'pi_veranstaltung', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Artikelnummer der einzelnen Veranstaltung.'],
            ['key' => 'pi_rechnungsbezeichnung', 'label' => 'Bezeichnung auf Rechnung', 'group' => 'pi_veranstaltung', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Titel inkl. Untertitel; Datum, Ort und Variantenzusatz ergänzen.'],
            ['key' => 'pi_zeitraum_von', 'label' => 'Veranstaltungszeitraum von', 'group' => 'pi_veranstaltung', 'type' => 'date', 'applies_to' => 'variant', 'description' => 'Muss ausgefüllt sein, damit die Besonderheiten greifen.'],
            ['key' => 'pi_zeitraum_bis', 'label' => 'Veranstaltungszeitraum bis', 'group' => 'pi_veranstaltung', 'type' => 'date', 'applies_to' => 'variant'],
            ['key' => 'pi_termine', 'label' => 'Veranstaltungstermine', 'group' => 'pi_veranstaltung', 'type' => 'table', 'applies_to' => 'variant', 'description' => 'Einzelne Tage mit Uhrzeit, Ort und Referent. Gibt es an einem Tag mehrere Referenten, bitte alle angeben.', 'columns' => [
                ['key' => 'bezeichnung', 'label' => 'Termin', 'type' => 'text'],
                ['key' => 'datum', 'label' => 'Datum', 'type' => 'date'],
                ['key' => 'uhrzeit_von', 'label' => 'Uhrzeit von', 'type' => 'text'],
                ['key' => 'uhrzeit_bis', 'label' => 'Uhrzeit bis', 'type' => 'text'],
                ['key' => 'ort', 'label' => 'Ort', 'type' => 'text'],
                ['key' => 'referent', 'label' => 'Referent', 'type' => 'text'],
            ]],
            ['key' => 'pi_alte_nummer', 'label' => 'ehemalige 6-stellige Nr.', 'group' => 'pi_veranstaltung', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Nur bei Veranstaltungen, die vor dem 01.12.2020 angelegt wurden.'],

            // Details-Blatt: Preis und Anmeldung je Variante.
            ['key' => 'pi_preis_netto', 'label' => 'Preis netto', 'group' => 'pi_preis', 'type' => 'decimal', 'applies_to' => 'variant', 'unit' => '€'],
            ['key' => 'pi_preis_brutto', 'label' => 'Preis brutto', 'group' => 'pi_preis', 'type' => 'decimal', 'applies_to' => 'variant', 'unit' => '€', 'description' => 'Im Excel automatisch aus dem Nettopreis berechnet.'],
            ['key' => 'pi_anmeldeschluss', 'label' => 'Anmeldeschluss', 'group' => 'pi_preis', 'type' => 'date', 'applies_to' => 'variant', 'description' => 'Bis wann sich Kunden anmelden können bzw. den Frühbucherrabatt erhalten.'],
            ['key' => 'pi_downloadcode', 'label' => 'Downloadcode', 'group' => 'pi_preis', 'type' => 'text', 'applies_to' => 'variant', 'description' => 'Muster: erste drei Ziffern des Veranstaltungscodes + yymmdd + letzte fünf Ziffern.'],
            ['key' => 'pi_tn_min', 'label' => 'min. TN-Zahl', 'group' => 'pi_preis', 'type' => 'integer', 'applies_to' => 'variant'],
            ['key' => 'pi_tn_max', 'label' => 'max. TN-Zahl', 'group' => 'pi_preis', 'type' => 'integer', 'applies_to' => 'variant'],

            // Besonderheiten-Blatt.
            ['key' => 'pi_abgrenzung_monate_jahr1', 'label' => 'Veranstaltungsmonate (aktuelles Jahr)', 'group' => 'pi_besonderheiten', 'type' => 'multiselect', 'applies_to' => 'variant', 'options' => $lists['monate'], 'description' => 'Nur ankreuzen, wenn die Rechnungsabgrenzung nicht „Single fulfillment date" ist.'],
            ['key' => 'pi_abgrenzung_monate_jahr2', 'label' => 'Veranstaltungsmonate (nächstes Jahr)', 'group' => 'pi_besonderheiten', 'type' => 'multiselect', 'applies_to' => 'variant', 'options' => $lists['monate']],
            ['key' => 'pi_versand_unterlagen', 'label' => 'Freischaltung bzw. Versand der Unterlagen', 'group' => 'pi_besonderheiten', 'type' => 'date', 'applies_to' => 'variant'],
            ['key' => 'pi_lms_ende', 'label' => 'Verfügbarkeitsende des Kurses im LMS', 'group' => 'pi_besonderheiten', 'type' => 'date', 'applies_to' => 'variant', 'description' => 'Setzt einen ausgefüllten Veranstaltungszeitraum voraus.'],
            ['key' => 'pi_sonstige_besonderheiten', 'label' => 'Sonstige Besonderheiten', 'group' => 'pi_besonderheiten', 'type' => 'textarea', 'applies_to' => 'variant', 'description' => 'z. B. Versandtermine für Lehrgangsunterlagen.'],
            ['key' => 'pi_begleitunterlagen', 'label' => 'Begleitunterlagen zur Rechnung', 'group' => 'pi_besonderheiten', 'type' => 'textarea', 'applies_to' => 'variant'],
            ['key' => 'pi_lms_bestandteile', 'label' => 'Bestandteile der Weiterbildung im LMS', 'group' => 'pi_besonderheiten', 'type' => 'table', 'applies_to' => 'variant', 'description' => 'Standard sind zwei Module für offene Seminare. Weicht der Kursaufbau davon ab, hier eintragen.', 'columns' => [
                ['key' => 'bezeichnung', 'label' => 'Bezeichnung des Moduls / der Lektion', 'type' => 'text'],
                ['key' => 'art', 'label' => 'Art', 'type' => 'text'],
                ['key' => 'format', 'label' => 'Format', 'type' => 'text'],
                ['key' => 'freischaltung_am', 'label' => 'Freischaltung am', 'type' => 'date'],
                ['key' => 'freischaltung_relativ', 'label' => 'Freischaltung relativ', 'type' => 'integer', 'unit' => 'Tage zum Start'],
                ['key' => 'probelektion', 'label' => 'Probelektion', 'type' => 'select', 'options' => ['ja', 'nein']],
            ]],
        ];
    }
}
