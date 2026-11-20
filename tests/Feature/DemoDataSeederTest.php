<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoDataSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_db_seed_creates_both_types_with_their_demo_products(): void
    {
        $this->seed();

        $this->assertSame(
            ['veranstaltung', 'veroeffentlichung'],
            ProductType::query()->orderBy('sort_order')->pluck('key')->all(),
        );
        $this->assertSame(['1203', '79450'], Product::query()->orderBy('sku')->pluck('sku')->all());

        // Kein Konto mit bekanntem Passwort.
        $this->assertSame(0, User::query()->count());
    }

    public function test_demo_data_is_not_seeded_in_production(): void
    {
        $this->app->detectEnvironment(fn () => 'production');

        $this->seed();

        $this->assertSame(0, ProductType::query()->count());
    }
}
