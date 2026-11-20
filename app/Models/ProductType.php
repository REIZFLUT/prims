<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\ProductTypeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Ein Produkt-Basistyp bestimmt, welche Gruppen und Attribute ein Produkt hat.
 *
 * Anders als in ArchStudio, wo alle Produkte eines Projekts dieselbe
 * Attributmaske tragen, bekommt jeder Typ sein eigenes Set: die Gruppen über
 * `product_type_attribute_group`, darin die Attribute einzeln über
 * `product_type_attribute` (siehe Admin\ProductTypeController@updateAssignments).
 *
 * @property int $id
 * @property string $key
 * @property string $label
 * @property string|null $description
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['key', 'label', 'description', 'sort_order'])]
class ProductType extends Model
{
    /** @use HasFactory<ProductTypeFactory> */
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
     * Die dem Typ zugeordneten Gruppen — die Reiter der Produktmaske.
     *
     * @return BelongsToMany<ProductAttributeGroup, $this>
     */
    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(
            ProductAttributeGroup::class,
            'product_type_attribute_group',
            'product_type_id',
            'group_id',
        )->withTimestamps();
    }

    /**
     * Die dem Typ zugeordneten Attribute, einzeln gewählt.
     *
     * @return BelongsToMany<ProductAttribute, $this>
     */
    public function attributes(): BelongsToMany
    {
        return $this->belongsToMany(
            ProductAttribute::class,
            'product_type_attribute',
            'product_type_id',
            'attribute_id',
        )->withTimestamps();
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
