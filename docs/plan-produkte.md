# PRIMS — Produkte und Produkt-Definitionen (eingefrorener Vertrag)

Dieses Dokument ist die verbindliche Schnittstelle für die Umsetzung. Es beschreibt, was
fertig ist (Integrator), was je Karte zu tun ist und woran ein Ergebnis gemessen wird.
Vorbild ist das Produkt-Modul aus ArchStudio (`~/Sites/arch-studio`) — übernommen wird die
Logik, nicht der Code: dort JSX + HeadlessUI + Projektbindung, hier TSX + global (ursprünglich shadcn, seit 20.11.2026 Fluent UI).

## Umfang (entschieden vom Nutzer)

1. **Nur Produkte in diesem Schritt** — Basistypen, Gruppen, Attribute, Produkte, Varianten und
   Attributwerte. Das Informationssystem (Eigenschaften + periodische Kennzahlen) folgt in
   einem späteren Schritt und wird dann **global**, nicht typabhängig.
2. **Zuordnung je Basistyp:** ein definiertes Set an Gruppen, darin die Attribute **einzeln
   wählbar**. Dasselbe Attribut bzw. dieselbe Gruppe darf in mehreren Typen hängen.
3. **Varianten mit Vererbung:** der Produktwert gilt, bis die Variante einen eigenen Wert
   speichert; Zurücksetzen löscht die Überschreibung.
4. Produkte sind **global** (kein Projekt), es gibt keine Basistyp-Mehrfachzuordnung: ein
   Produkt hat genau einen Typ.

## Fertig (Integrator, committet)

- Migrationen und Models: `product_types`, `product_attribute_groups`, `product_attributes`,
  `product_type_attribute_group`, `product_type_attribute`, `products`, `product_variants`,
  `product_attribute_values`, `product_variant_attribute_values`.
- Rechte-Bereiche `products` und `product_definitions` in `config/permissions.php`.
- Alle Routen (`routes/web.php`, `routes/admin.php`) und die Controller-Rümpfe mit den
  endgültigen Signaturen; Navigation in `resources/js/components/app-sidebar.tsx`.
- Servermeldungen in `lang/de.json` — neue Meldungen dort ergänzen, nicht als Klartext.
- Wayfinder-Module (`resources/js/routes/**`, `resources/js/actions/**`): nach
  Routen-/Signaturänderungen `php artisan wayfinder:generate --with-form` laufen lassen.

## Harte Regeln für alle Karten

- **Nichts außerhalb des eigenen Arbeitsbaums ändern** und **nichts committen** — die Bäume
  bleiben schmutzig, der Integrator committet und merged.
- **Nur eigene Dateien anfassen** (Eigentumsliste unten). Fehlt etwas im Vertrag, das du
  brauchst: melden, nicht selbst ergänzen.
- Kein `npm run build` in den Arbeitsbäumen (Ressourcen: 4 Kerne). Der Integrator baut einmal
  auf main. Karten mit Frontend laufen `npm run check:fix` und `npm run types:check`.
- PHP nach jeder Änderung: `vendor/bin/pint --dirty`. Tests: `php artisan test --compact`.
- Alle Texte der Oberfläche deutsch, direkt im TSX. Servermeldungen über `__()`, Keys in
  `lang/de.json` — die dort vorhandenen Meldungen sind zu verwenden, nicht zu erfinden.
- **Keine `can`-Props:** Fähigkeiten kommen im Frontend aus `auth.permissions` über
  `usePermissions()`; geprüft wird serverseitig über `->can()` an der Route (schon gesetzt).
- Ausgangsstand: **57 Tests, 221 Assertions, alle grün** (`php artisan test --compact`).

## Datenmodell

```
product_types            id, key (unique), label, description?, sort_order
product_attribute_groups id, key (unique), label, sort_order
product_attributes       id, group_id? (nullOnDelete), key (unique, global), label,
                         description?, type (text|textarea|integer|decimal|boolean|date|
                         datetime|url|select|multiselect|table), options? (json), unit?,
                         applies_to (product|variant), sort_order
product_type_attribute_group   product_type_id, group_id            (PK beide, +index group_id)
product_type_attribute         product_type_id, attribute_id        (PK beide, +index attribute_id)
products                 id, product_type_id (restrictOnDelete), name, sku?, description?, sort_order
product_variants         id, product_id (cascade), name, sku?, sort_order
product_attribute_values        id, product_id, attribute_id, value (json), unique(product,attribute)
product_variant_attribute_values id, variant_id, attribute_id, value (json), unique(variant,attribute)
```

Modelle: `ProductType` (`groups()`, `attributes()`, `products()`), `ProductAttributeGroup`
(`attributes()`), `ProductAttribute` (`group()`, `values()`, `variantValues()`,
`getTypes()`, `getColumnTypes()`, `getAppliesTo()`), `Product` (`type()`, `variants()`,
`attributeValues()`), `ProductVariant` (`product()`, `attributeValues()`,
`resolvedAttributeValues()`), dazu die beiden Wert-Modelle.

**Regeln, die der Server durchsetzt**

- Ein Attribut ist einem Typ nur zuordenbar, wenn seine Gruppe dem Typ ebenfalls zugeordnet
  ist. Attribute **ohne** Gruppe (`group_id = null`) sind direkt zuordenbar und erscheinen im
  Reiter „Allgemein".
- Beim Setzen der Zuordnungen wird immer der **ganze Satz** ersetzt. Attribute, deren Gruppe
  im gesendeten `group_ids` fehlt, fallen still heraus; der Toast nennt die Zahl
  (`__('Type assignments removed: :count')`).
- Wird die Gruppe eines Attributs geändert, fallen Zuordnungen zu Typen weg, die die neue
  Gruppe nicht führen — gleiche Meldung mit gleicher Zahl.
- `applies_to = 'variant'`-Attribute haben **keinen** Produktwert; ein Produktwert dafür wird
  ignoriert.
- Ein leerer Wert (`null`, `''`, `[]`) **löscht die Wertezeile** statt sie zu schreiben.
- Typwechsel eines Produkts löscht keine Werte; unsichtbare Werte bleiben gespeichert.

## Routen und Rechte (fertig, nicht ändern)

| Route (Name)                                                                            | Recht                        |
| --------------------------------------------------------------------------------------- | ---------------------------- |
| `GET products` (`products.index`)                                                       | `products.view`              |
| `POST products` (`products.store`)                                                      | `products.create`            |
| `GET products/{product}` (`products.show`)                                              | `products.view`              |
| `PUT products/{product}` (`products.update`)                                            | `products.update`            |
| `DELETE products/{product}` (`products.destroy`)                                        | `products.delete`            |
| `PUT products/{product}/attributes` (`products.attributes`)                             | `products.update`            |
| `POST products/{product}/variants` (`products.variants.store`)                          | `products.create`            |
| `PUT products/{product}/variants/{variant}` (`products.variants.update`)                | `products.update`            |
| `DELETE products/{product}/variants/{variant}` (`products.variants.destroy`)            | `products.delete`            |
| `PUT products/{product}/variants/{variant}/attributes` (`products.variants.attributes`) | `products.update`            |
| `GET admin/product-types` (`admin.product-types.index`)                                 | `product_definitions.view`   |
| `POST admin/product-types` (`admin.product-types.store`)                                | `product_definitions.create` |
| `PUT admin/product-types/{type}` (`admin.product-types.update`)                         | `product_definitions.update` |
| `DELETE admin/product-types/{type}` (`admin.product-types.destroy`)                     | `product_definitions.delete` |
| `PUT admin/product-types/{type}/assignments` (`admin.product-types.assignments`)        | `product_definitions.update` |
| `GET admin/product-attributes` (`admin.product-attributes.index`)                       | `product_definitions.view`   |
| `POST admin/product-attributes` (`admin.product-attributes.store`)                      | `product_definitions.create` |
| `POST admin/product-attributes/reorder` (`admin.product-attributes.reorder`)            | `product_definitions.update` |
| `PUT admin/product-attributes/{attribute}` (`admin.product-attributes.update`)          | `product_definitions.update` |
| `DELETE admin/product-attributes/{attribute}` (`admin.product-attributes.destroy`)      | `product_definitions.delete` |
| `POST admin/product-attribute-groups` (`admin.product-attribute-groups.store`)          | `product_definitions.create` |
| `POST admin/product-attribute-groups/reorder` (`…reorder`)                              | `product_definitions.update` |
| `PUT admin/product-attribute-groups/{group}` (`…update`)                                | `product_definitions.update` |
| `DELETE admin/product-attribute-groups/{group}` (`…destroy`)                            | `product_definitions.delete` |

## Prop- und Payload-Vertrag

`products/index` → `products` (Liste), `productTypes` (für den Filter und das Anlege-Formular):

```json
{
    "products": [
        {
            "id": 1,
            "product_type_id": 2,
            "name": "…",
            "sku": null,
            "description": null,
            "sort_order": 0,
            "variants_count": 3,
            "type": { "id": 2, "label": "…" }
        }
    ],
    "productTypes": [{ "id": 2, "key": "…", "label": "…" }]
}
```

`products/show` → nur die Attribute/Gruppen **des Typs** dieses Produkts:

```json
{
    "product": {
        "id": 1,
        "product_type_id": 2,
        "name": "…",
        "sku": null,
        "description": null,
        "sort_order": 0,
        "type": { "id": 2, "label": "…" }
    },
    "attributeGroups": [{ "id": 5, "key": "…", "label": "…", "sort_order": 0 }],
    "attributes": [
        {
            "id": 9,
            "group_id": 5,
            "key": "…",
            "label": "…",
            "description": null,
            "type": "select",
            "options": ["a", "b"],
            "unit": null,
            "applies_to": "product",
            "sort_order": 0
        }
    ],
    "attributeValues": { "9": "a" },
    "variants": [
        {
            "id": 4,
            "product_id": 1,
            "name": "…",
            "sku": null,
            "sort_order": 0,
            "resolved_attribute_values": {
                "9": { "value": "b", "inherited": false }
            }
        }
    ],
    "attributeTypes": { "text": "Text", "select": "Auswahl" }
}
```

`admin/product-types/index` → `types` (mit Zuordnung), `groups`, `attributes`:

```json
{
    "types": [
        {
            "id": 2,
            "key": "…",
            "label": "…",
            "description": null,
            "sort_order": 0,
            "products_count": 0,
            "group_ids": [5],
            "attribute_ids": [9]
        }
    ],
    "groups": [{ "id": 5, "key": "…", "label": "…", "sort_order": 0 }],
    "attributes": [
        {
            "id": 9,
            "group_id": 5,
            "key": "…",
            "label": "…",
            "type": "select",
            "applies_to": "product",
            "sort_order": 0
        }
    ]
}
```

`admin/product-attributes/index` → `groups`, `attributes` (vollständig, inkl. `options`/`unit`/
`description`), `attributeTypes`, `columnTypes`, `appliesTo`.

**Schreibende Payloads**

- `POST products` / `PUT products/{product}`: `{product_type_id, name, sku|null, description|null}`;
  `sort_order` berechnet der Server.
- `POST products/{product}/variants` / `PUT …/variants/{variant}`: `{name, sku|null}`.
- `PUT products/{product}/attributes`: `{attributes: [{attribute_id, value}]}` — nur Attribute des
  Typs mit `applies_to = product`; alles andere wird ignoriert.
- `PUT …/variants/{variant}/attributes`: `{attributes: [{attribute_id, value}]}` — Varianten­attribute
  plus Überschreibungen; leerer Wert löscht.
- `PUT admin/product-types/{type}/assignments`: `{group_ids: number[], attribute_ids: number[]}`.
- `POST admin/product-attributes/reorder`: `{attributes: [{id, sort_order}]}`;
  `POST admin/product-attribute-groups/reorder`: `{groups: [{id, sort_order}]}`.
- Typ/Attribut/Gruppe: `{key, label, description?, sort_order?}` bzw. `{key, label, sort_order?}`;
  beim Attribut zusätzlich `type`, `group_id|null`, `unit|null`, `options`, `applies_to`. Für
  `type = table` ist `options.columns = [{key, label, type, unit?, options?}]` Pflicht (mindestens
  eine Spalte, `key` je Spalte eindeutig, Spaltentypen aus `getColumnTypes()`); `options` wird nur
  bei `select`/`multiselect`/`table` gespeichert, sonst `null`.

## Löschverhalten (so entschieden)

- **Basistyp:** nur löschbar, wenn kein Produkt ihn verwendet →
  `ValidationException('product_type' => trans_choice('The product type is still used by :count product.|…'))`.
- **Attribut:** nur löschbar, wenn keine Produkt- und keine Variantenwerte daran hängen →
  `ValidationException('attribute' => trans_choice('The attribute is still used by :count product.|…'))`
  (gezählt werden Produkte mit Werten).
- **Attributgruppe:** löschbar; ihre Attribute bleiben und rutschen nach „Allgemein".
- **Produkt:** löschbar (Varianten und Werte gehen mit). **Variante:** löschbar.

## Eigentum (eine Datei gehört genau einer Karte)

**Karte „Definitions-Verwaltung"**
`app/Http/Controllers/Admin/ProductTypeController.php`, `…/ProductAttributeController.php`,
`…/ProductAttributeGroupController.php` (nur Rümpfe füllen),
`resources/js/pages/admin/product-types/index.tsx`, `resources/js/pages/admin/product-attributes/index.tsx`,
`tests/Feature/Admin/ProductDefinitions*.php`, bei Bedarf eigene `app/Http/Requests/Admin/Product*.php`.

**Karte „Fach-Backend"**
`app/Http/Controllers/ProductController.php`, `app/Http/Controllers/ProductVariantController.php`,
`app/Http/Controllers/Concerns/ValidatesProductAttributeValues.php` (neu),
`tests/Feature/Products/ProductControllerTest.php`, `tests/Feature/Products/ProductVariantControllerTest.php`.

**Karte „Fach-Frontend"**
`resources/js/pages/products/index.tsx`, `resources/js/pages/products/show.tsx`,
`resources/js/components/products/*.tsx`.

**Integrator (nicht anfassen):** `routes/*`, `config/permissions.php`, `app/Models/*`,
`database/{migrations,factories}/*`, `resources/js/components/app-sidebar.tsx`, `lang/de.json`,
`docs/*`, `resources/js/routes/**`, `resources/js/actions/**`.

## Kriterien je Karte

- **Definitions-Verwaltung:** Seite listet Typen mit Gruppen-Zuordnung und darunter die wählbaren
  Attribute; der Server setzt die Gruppenregel durch (Test: Attribut einer nicht zugeordneten
  Gruppe wird entfernt und die Zahl gemeldet). Gruppen und Attribute lassen sich anlegen,
  bearbeiten, sortieren und löschen; Löschversuche mit Bestand liefern die Meldung, nicht 500.
- **Fach-Backend:** Typvalidierung je Attributtyp (inkl. `table` mit Spaltenprüfung), leerer Wert
  löscht, geerbte Werte kommen als `inherited: true` aus `resolved_attribute_values`, ein
  Produktwert für `applies_to = variant` wird ignoriert, fremde Variante über die id eines anderen
  Produkts gibt 404 (scopeBindings). Tests über HTTP wie ein Aufrufer.
- **Fach-Frontend:** Liste mit Typ-Filter und Dialogen zum Anlegen/Bearbeiten/Löschen; Maske mit
  Reitern je Gruppe, Reiter „Allgemein" für ungruppierte Attribute, Raster mit den Feldern aller
  Typen (inkl. Tabellen-Editor), links Varianten mit „Geerbt / Überschreiben / Zurücksetzen".
  Nachweis: `npm run check:fix`, `npm run types:check` sauber (ohne `npm run build`).
