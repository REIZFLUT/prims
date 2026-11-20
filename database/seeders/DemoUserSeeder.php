<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Demo-Konto für die lokale Abnahme (Browser-Klicks) mit einem bewusst
 * bekannten Passwort.
 *
 * Absichtlich **nicht** in DatabaseSeeder eingetragen und gegen Produktion
 * gesperrt: sonst stünde in jeder Installation ein Konto mit bekanntem
 * Passwort. Aufruf von Hand:
 *
 *     php artisan db:seed --class=DemoUserSeeder
 *
 * Das Passwort setzt das Modell selbst (`hashed`-Cast), deshalb steht hier der
 * Klartext — genau wie im Befehl `prims:admin --password=…`.
 */
class DemoUserSeeder extends Seeder
{
    public const EMAIL = 'demo@example.com';

    public const PASSWORD = 'password';

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('Der Demo-Seeder legt kein Konto in Produktion an.');

            return;
        }

        // Vollzugriff, damit die Abnahme alle Bereiche sieht; der Rollenpfad
        // (Nav nur mit Recht, 403 ohne) ist durch Feature-Tests abgedeckt.
        $role = Role::query()->where('full_access', true)->first();

        $user = User::query()->firstOrNew(['email' => self::EMAIL]);

        $user->forceFill([
            'name' => $user->name ?: 'Demo',
            'password' => self::PASSWORD,
            'role_id' => $role?->id,
            'is_active' => true,
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        $this->command?->info(sprintf(
            'Demo-Konto bereit: %s (Rolle: %s)',
            $user->email,
            $role?->name ?? 'keine',
        ));
    }
}
