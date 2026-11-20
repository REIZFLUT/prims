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
     * Der Fehlerschlüssel eines Attributwerts: `values.<attribute_id>`, bei
     * Tabellenzellen `values.<attribute_id>.<zeile>.<spalte>`. So kann die Maske
     * jeden Fehler dem richtigen Feld zuordnen, auch über Reiter hinweg.
     */
    protected function attributeErrorKey(ProductAttribute $attribute): string
    {
        return "values.{$attribute->id}";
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

        $this->validateScalarValue(
            $value,
            $attribute->type,
            $attribute->options,
            $this->attributeErrorKey($attribute),
            $attribute->label,
        );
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
        $key = $this->attributeErrorKey($attribute);

        $this->validateNested($key, $value, ['array', 'list'], $attribute->label);

        /** @var array<int, array<string, mixed>> $columns */
        $columns = $attribute->options['columns'] ?? [];
        $columnsByKey = collect($columns)->keyBy('key');

        foreach ($value as $rowIndex => $row) {
            $rowName = __(':attribute, row :row', ['attribute' => $attribute->label, 'row' => $rowIndex + 1]);

            $this->validateNested("{$key}.{$rowIndex}", $row, ['array'], $rowName);

            foreach ($row as $columnKey => $cellValue) {
                $column = $columnsByKey->get($columnKey);

                if ($column === null) {
                    throw ValidationException::withMessages([
                        "{$key}.{$rowIndex}.{$columnKey}" => __('Unknown column :key.', ['key' => $columnKey]),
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
                    "{$key}.{$rowIndex}.{$columnKey}",
                    "{$rowName}: {$column['label']}",
                );
            }
        }
    }

    /**
     * Prüft einen Skalarwert (Attributwert oder Tabellenzelle) gegen die
     * Regeln seines Typs. Der Schlüssel bestimmt, unter welchem Namen ein
     * Fehler im Fehlerbeutel landet; `$name` steht in der Meldung.
     *
     * @param  array<array-key, mixed>|null  $options
     *
     * @throws ValidationException
     */
    protected function validateScalarValue(mixed $value, string $type, ?array $options, string $key, string $name): void
    {
        $rules = $this->scalarValueRules($type, $options, $key);

        $this->validateNested($key, $value, $rules[$key], $name, array_diff_key($rules, [$key => true]));
    }

    /**
     * Validiert einen Wert unter einem Punkt-Schlüssel. Die Daten werden dazu
     * passend verschachtelt, sonst findet der Validator sie nicht.
     *
     * @param  array<int, mixed>  $rules
     * @param  array<string, mixed>  $extraRules
     *
     * @throws ValidationException
     */
    private function validateNested(string $key, mixed $value, array $rules, string $name, array $extraRules = []): void
    {
        $data = [];
        Arr::set($data, $key, $value);

        $names = [$key => $name];

        foreach (array_keys($extraRules) as $extraKey) {
            $names[$extraKey] = $name;
        }

        Validator::make($data, [$key => $rules] + $extraRules, [], $names)->validate();
    }

    /**
     * Die Validierungsregeln für einen einzelnen Skalarwert — gemeinsam
     * genutzt von Attributen und den Zellen eines `table`-Attributs.
     *
     * @param  array<array-key, mixed>|null  $options
     * @return array<string, mixed>
     */
    protected function scalarValueRules(string $type, ?array $options, string $key): array
    {
        $allowed = array_values(array_map(strval(...), $options ?? []));

        return match ($type) {
            'integer' => [$key => ['integer']],
            'decimal' => [$key => ['numeric']],
            'date' => [$key => ['date']],
            'datetime' => [$key => ['date']],
            'boolean' => [$key => ['boolean']],
            'url' => [$key => ['url']],
            'select' => [$key => ['string', Rule::in($allowed)]],
            'multiselect' => [$key => ['array', 'list'], "{$key}.*" => [Rule::in($allowed)]],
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
