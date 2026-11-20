<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\ProductAttributeGroupFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Eine Attributgruppe ist ein Reiter der Produktmaske. Ein Attribut gehört
 * höchstens einer Gruppe; Attribute ohne Gruppe landen im Reiter „Allgemein".
 *
 * @property int $id
 * @property string $key
 * @property string $label
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['key', 'label', 'sort_order'])]
class ProductAttributeGroup extends Model
{
    /** @use HasFactory<ProductAttributeGroupFactory> */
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
     * Die Attribute dieses Reiters, in Bearbeitungsreihenfolge.
     *
     * @return HasMany<ProductAttribute, $this>
     */
    public function attributes(): HasMany
    {
        return $this->hasMany(ProductAttribute::class, 'group_id')->orderBy('sort_order');
    }
}
