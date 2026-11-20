<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\ProductVariantFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Eine Variante eines Produkts.
 *
 * @property int $id
 * @property int $product_id
 * @property string $name
 * @property string|null $sku
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Product|null $product
 */
#[Fillable(['product_id', 'name', 'sku', 'sort_order'])]
class ProductVariant extends Model
{
    /** @use HasFactory<ProductVariantFactory> */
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
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * Die eigenen Werte der Variante: Überschreibungen geerbter Produktwerte
     * plus die Werte reiner Variantenattribute.
     *
     * @return HasMany<ProductVariantAttributeValue, $this>
     */
    public function attributeValues(): HasMany
    {
        return $this->hasMany(ProductVariantAttributeValue::class, 'variant_id');
    }

    /**
     * Die wirksamen Attributwerte der Variante, nach Attribut-id geschlüsselt.
     *
     * Werte des Basisprodukts gelten, bis die Variante einen eigenen Wert
     * speichert; wird die Überschreibung gelöscht, gilt wieder der geerbte Wert.
     *
     * @return array<int, array{value: mixed, inherited: bool}>
     */
    public function resolvedAttributeValues(): array
    {
        $this->loadMissing(['attributeValues', 'product.attributeValues']);

        $resolved = [];

        foreach ($this->product->attributeValues as $inherited) {
            $resolved[(int) $inherited->attribute_id] = [
                'value' => $inherited->value,
                'inherited' => true,
            ];
        }

        foreach ($this->attributeValues as $override) {
            $resolved[(int) $override->attribute_id] = [
                'value' => $override->value,
                'inherited' => false,
            ];
        }

        return $resolved;
    }
}
