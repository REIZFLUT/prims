<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\ProductAttributeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Eine globale Attributdefinition.
 *
 * Der `key` ist global eindeutig. Dasselbe Attribut in mehreren Basistypen zu
 * verwenden ist die gewollte Überschneidung; ein zweites Attribut mit gleichem
 * Label wäre die falsche Antwort darauf.
 *
 * `applies_to` unterscheidet Attribute des Basisprodukts — sie werden an
 * Varianten vererbt, solange diese keinen eigenen Wert speichern — von reinen
 * Variantenattributen.
 *
 * @property int $id
 * @property int|null $group_id
 * @property string $key
 * @property string $label
 * @property string|null $description
 * @property string $type
 * @property array<array-key, mixed>|null $options Auswahlwerte (Liste) bzw. bei `table` {columns: [...]}
 * @property string|null $unit
 * @property string $applies_to
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read ProductAttributeGroup|null $group
 */
#[Fillable(['group_id', 'key', 'label', 'description', 'type', 'options', 'unit', 'applies_to', 'sort_order'])]
class ProductAttribute extends Model
{
    /** @use HasFactory<ProductAttributeFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'sort_order' => 'integer',
        ];
    }

    /**
     * Der Reiter, in dem dieses Attribut erscheint. Attribute ohne Gruppe
     * rendert die Maske im Reiter „Allgemein".
     *
     * @return BelongsTo<ProductAttributeGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(ProductAttributeGroup::class, 'group_id');
    }

    /**
     * Die am Basisprodukt gespeicherten Werte.
     *
     * @return HasMany<ProductAttributeValue, $this>
     */
    public function values(): HasMany
    {
        return $this->hasMany(ProductAttributeValue::class, 'attribute_id');
    }

    /**
     * Die auf Variantenebene gespeicherten Werte (Überschreibungen und reine
     * Variantenwerte).
     *
     * @return HasMany<ProductVariantAttributeValue, $this>
     */
    public function variantValues(): HasMany
    {
        return $this->hasMany(ProductVariantAttributeValue::class, 'attribute_id');
    }

    /**
     * Die wählbaren Attributtypen.
     *
     * @return array<string, string>
     */
    public static function getTypes(): array
    {
        return [
            'text' => 'Text',
            'textarea' => 'Langtext',
            'integer' => 'Ganzzahl',
            'decimal' => 'Dezimalzahl',
            'boolean' => 'Ja/Nein',
            'date' => 'Datum',
            'datetime' => 'Datum & Uhrzeit',
            'url' => 'Link',
            'select' => 'Auswahl',
            'multiselect' => 'Mehrfachauswahl',
            'table' => 'Tabelle',
        ];
    }

    /**
     * Die Eingabetypen für die Spalten eines `table`-Attributs: jeder
     * Skalartyp außer `table` selbst, damit sich Tabellen nicht verschachteln.
     *
     * @return array<string, string>
     */
    public static function getColumnTypes(): array
    {
        return array_diff_key(self::getTypes(), ['table' => true]);
    }

    /**
     * Die Reichweite eines Attributs.
     *
     * @return array<string, string>
     */
    public static function getAppliesTo(): array
    {
        return [
            'product' => 'Produkt (wird an Varianten vererbt)',
            'variant' => 'Nur Varianten',
        ];
    }
}
