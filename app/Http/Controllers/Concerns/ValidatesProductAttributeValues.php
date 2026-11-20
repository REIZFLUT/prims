<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Product;
use App\Models\ProductAttribute;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Gemeinsame Typprüfung für Attributwerte — Produkt- wie Variantenebene.
 *
 * Welche Regeln ein Wert bekommt, steht am Attribut (`type`, `options`), nicht
 * am Aufrufer: deshalb liegt die Prüfung hier und wird von ProductController
 * und ProductVariantController geteilt. Ein `table`-Wert ist eine Liste von
 * Zeilen; jede Zelle wird gegen den Typ ihrer Spalte geprüft, unbekannte
 * Spalten werden abgelehnt statt still gespeichert.
 *
 * Ein leerer Wert (`null`, `''`, `[]`) wird hier nicht geprüft — er löscht die
 * Wertezeile und ist damit kein Wert, sondern ein Zurücksetzen. Die Aufrufer
 * entscheiden das vor der Prüfung (`isEmptyAttributeValue()`).
 */
trait ValidatesProductAttributeValues
{
    /**
     * Die Attribute, die der Basistyp des Produkts führt, nach id geschlüsselt.
     *
     * Nur diese Attribute darf ein Payload adressieren; alles andere wird
     * ignoriert. Mit `$appliesTo` lässt sich auf eine Reichweite einschränken
     * (`product` für Werte des Basisprodukts, `variant` für reine
     * Variantenattribute, `null` für beide).
     *
     * @return Collection<int, ProductAttribute>
     */
    protected function typeAttributes(Product $product, ?string $appliesTo = null): Collection
    {
        return $product->type
            ->attributes()
            ->when($appliesTo !== null, fn ($query) => $query->where('product_attributes.applies_to', $appliesTo))
            ->orderBy('product_attributes.sort_order')
            ->orderBy('product_attributes.label')
            ->get()
            ->keyBy('id');
    }

    /**
     * Prüft einen einzelnen Wert gegen die Regeln seines Attributtyps.
     *
     * @throws ValidationException
     */
    protected function validateAttributeValue(ProductAttribute $attribute, mixed $value): void
    {
        if ($attribute->type === 'table') {
            $this->validateTableValue($attribute, $value);

            return;
        }

        $this->validateScalarValue($value, $attribute->type, $attribute->options);
    }

    /**
     * Prüft einen `table`-Wert: eine Liste von Zeilen, jede Zeile eine Map
     * Spaltenschlüssel => Zellwert. Zellen werden gegen den Typ ihrer Spalte
     * geprüft; unbekannte Spalten sind ein Fehler.
     *
     * @throws ValidationException
     */
    protected function validateTableValue(ProductAttribute $attribute, mixed $value): void
    {
        Validator::make(['value' => $value], ['value' => ['array']])->validate();

        /** @var array<int, array<string, mixed>> $columns */
        $columns = $attribute->options['columns'] ?? [];
        $columnsByKey = collect($columns)->keyBy('key');

        foreach ((array) $value as $rowIndex => $row) {
            Validator::make(['row' => $row], ['row' => ['array']])->validate();

            foreach ($row as $columnKey => $cellValue) {
                $column = $columnsByKey->get($columnKey);

                if ($column === null) {
                    throw ValidationException::withMessages([
                        "value.{$rowIndex}.{$columnKey}" => __('Unknown column :key.', ['key' => $columnKey]),
                    ]);
                }

                if ($this->isEmptyAttributeValue($cellValue)) {
                    continue;
                }

                // Zellen melden ihren Fehler am eigenen Schlüssel, damit die
                // Maske die betroffene Zelle markieren kann.
                $this->validateScalarValue(
                    $cellValue,
                    (string) $column['type'],
                    $column['options'] ?? null,
                    "value.{$rowIndex}.{$columnKey}",
                );
            }
        }
    }

    /**
     * Prüft einen Skalarwert (Attributwert oder Tabellenzelle) gegen die
     * Regeln seines Typs. Der Schlüssel bestimmt, unter welchem Namen ein
     * Fehler im Fehlerbeutel landet.
     *
     * @param  array<array-key, mixed>|null  $options
     *
     * @throws ValidationException
     */
    protected function validateScalarValue(mixed $value, string $type, ?array $options, string $key = 'value'): void
    {
        // Der Schlüssel darf Punkte enthalten (Tabellenzelle); die Daten müssen
        // dazu passend verschachtelt sein, sonst findet der Validator sie nicht.
        $data = [];
        Arr::set($data, $key, $value);

        Validator::make($data, $this->scalarValueRules($type, $options, $key))->validate();
    }

    /**
     * Die Validierungsregeln für einen einzelnen Skalarwert — gemeinsam
     * genutzt von Attributen und den Zellen eines `table`-Attributs.
     *
     * @param  array<array-key, mixed>|null  $options
     * @return array<string, mixed>
     */
    protected function scalarValueRules(string $type, ?array $options, string $key = 'value'): array
    {
        $allowed = array_values(array_map(strval(...), $options ?? []));

        return match ($type) {
            'integer' => [$key => ['integer']],
            'decimal' => [$key => ['numeric']],
            'date' => [$key => ['date']],
            'datetime' => [$key => ['date']],
            'boolean' => [$key => ['boolean']],
            'url' => [$key => ['url']],
            'select' => [$key => [Rule::in($allowed)]],
            'multiselect' => [$key => ['array'], "{$key}.*" => [Rule::in($allowed)]],
            default => [$key => ['string']],
        };
    }

    /**
     * Ob ein gesendeter Wert leer ist — dann wird die Wertezeile gelöscht
     * statt geschrieben (Zurücksetzen stellt den geerbten Wert wieder her).
     */
    protected function isEmptyAttributeValue(mixed $value): bool
    {
        return $value === null || $value === '' || $value === [];
    }
}
