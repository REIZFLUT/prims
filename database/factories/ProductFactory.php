<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'product_type_id' => ProductType::factory(),
            'name' => fake()->unique()->words(2, true),
            'sku' => null,
            'description' => null,
            'sort_order' => 0,
        ];
    }

    /**
     * Kurzform für Tests: `Product::factory()->ofType($type)`.
     */
    public function ofType(ProductType $type): static
    {
        return $this->state(fn () => ['product_type_id' => $type->id]);
    }
}
