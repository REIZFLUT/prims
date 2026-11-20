<?php

namespace Database\Factories;

use App\Models\ProductAttributeGroup;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ProductAttributeGroup>
 */
class ProductAttributeGroupFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $label = fake()->unique()->word();

        return [
            'key' => Str::slug($label, '_'),
            'label' => ucfirst($label),
            'sort_order' => 0,
        ];
    }
}
