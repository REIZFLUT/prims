<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Demo-Daten: die beiden Basistypen samt Reitern, Attributen und Wertelisten
 * und je ein Beispielprodukt –
 *
 *  - Veranstaltung mit „79450 Lehrgang Bauhofleitung“ (VeranstaltungSeeder),
 *  - Veröffentlichung mit „LBW“, nach der echten PI 120397_PI_AL.xlsx
 *    (VeroeffentlichungSeeder; nutzt geteilte Felder der Veranstaltung, deshalb
 *    danach).
 *
 * Läuft mit `php artisan db:seed` (DatabaseSeeder) oder einzeln:
 *
 *     php artisan db:seed --class=DemoDataSeeder
 *
 * Beide Seeder sind additiv und idempotent. In Produktion legt der Seeder
 * nichts an – dort sollen keine Beispielprodukte entstehen. Das Demo-Konto
 * (DemoUserSeeder, bekanntes Passwort) gehört bewusst nicht dazu.
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('Demo-Daten werden in Produktion nicht angelegt.');

            return;
        }

        $this->call([
            VeranstaltungSeeder::class,
            VeroeffentlichungSeeder::class,
        ]);
    }
}
