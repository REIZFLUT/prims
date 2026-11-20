<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Die Systemrollen legt die Migration an. Den ersten Admin legt
     * `php artisan prims:admin <email>` an, nicht der Seeder – sonst stünde
     * ein bekanntes Passwort in jeder Installation.
     */
    public function run(): void
    {
        $this->call(DemoDataSeeder::class);
    }
}
