<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Ein Produkt — globale Stammdaten, anders als in ArchStudio ohne Projektbezug.
 *
 * Ein Produkt hat genau einen Basistyp. Ein Typwechsel löscht keine Werte:
 * Werte von Attributen, die im neuen Typ fehlen, bleiben gespeichert und
 * erscheinen wieder, sobald der Typ sie wieder führt.
 *
 * @property int $id
 * @property int $product_type_id
 * @property string $name
 * @property string|null $sku
 * @property string|null $description
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read ProductType|null $type
 */
#[Fillable(['product_type_id', 'name', 'sku', 'description', 'sort_order'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }

    /**
     * Der Basistyp des Produkts — er bestimmt Reiter und Attribute.
     *
     * @return BelongsTo<ProductType, $this>
     */
    public function type(): BelongsTo
    {
        return $this->belongsTo(ProductType::class, 'product_type_id');
    }

    /**
     * Die Varianten, in Bearbeitungsreihenfolge.
     *
     * @return HasMany<ProductVariant, $this>
     */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class)->orderBy('sort_order');
    }

    /**
     * Die am Basisprodukt gespeicherten Attributwerte. Varianten erben sie,
     * solange sie keinen eigenen Wert speichern.
     *
     * @return HasMany<ProductAttributeValue, $this>
     */
    public function attributeValues(): HasMany
    {
        return $this->hasMany(ProductAttributeValue::class);
    }
}
