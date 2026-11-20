<?php

namespace Database\Factories;

use App\Models\ProductAttribute;
use App\Models\ProductAttributeGroup;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ProductAttribute>
 */
class ProductAttributeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $label = fake()->unique()->word();

        return [
            'group_id' => null,
            'key' => Str::slug($label, '_'),
            'label' => ucfirst($label),
            'description' => null,
            'type' => 'text',
            'options' => null,
            'unit' => null,
            'applies_to' => 'product',
            'sort_order' => 0,
        ];
    }

    public function inGroup(ProductAttributeGroup $group): static
    {
        return $this->state(fn () => ['group_id' => $group->id]);
    }

    /**
     * Der Attributtyp und — bei `select`, `multiselect` und `table` — dessen
     * Optionsnutzlast.
     *
     * @param  array<array-key, mixed>|null  $options
     */
    public function ofType(string $type, ?array $options = null): static
    {
        return $this->state(fn () => ['type' => $type, 'options' => $options]);
    }

    /**
     * Reichweite des Attributs: 'product' (wird an Varianten vererbt) oder
     * 'variant'.
     */
    public function appliesTo(string $scope): static
    {
        return $this->state(fn () => ['applies_to' => $scope]);
    }
}
