<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

class CreateAdminCommand extends Command
{
    /**
     * @var string
     */
    protected $signature = 'prims:admin
        {email : E-Mail-Adresse des Admins}
        {--name= : Anzeigename (nur beim Anlegen, Standard: Administrator)}
        {--password= : Passwort; ohne Angabe wird gefragt bzw. eins erzeugt}';

    /**
     * @var string
     */
    protected $description = 'Legt einen Administrator an oder setzt Passwort, Rolle und Status eines bestehenden zurück';

    public function handle(): int
    {
        $role = Role::query()->where('full_access', true)->first();

        if ($role === null) {
            $this->error('Keine Rolle mit Vollzugriff gefunden. Laufen die Migrationen?');

            return self::FAILURE;
        }

        $email = Str::lower((string) $this->argument('email'));
        $user = User::query()->where('email', $email)->first();

        $password = $this->option('password');
        $generated = false;

        if (! $password && $this->input->isInteractive()) {
            $password = password(label: 'Passwort (leer = zufällig erzeugen)');
        }

        if (! $password) {
            $password = Str::password(20, symbols: false);
            $generated = true;
        }

        $user ??= new User([
            'email' => $email,
            'name' => $this->option('name') ?: ($this->input->isInteractive()
                ? text(label: 'Name', default: 'Administrator', required: true)
                : 'Administrator'),
        ]);

        $existed = $user->exists;

        $user->forceFill([
            'password' => $password,
            'role_id' => $role->id,
            'is_active' => true,
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        $this->info(($existed ? 'Admin aktualisiert: ' : 'Admin angelegt: ').$user->email);

        if ($generated) {
            $this->line("Passwort: <comment>{$password}</comment>");
        }

        return self::SUCCESS;
    }
}
