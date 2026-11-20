<?php

namespace App\Models;

use App\Support\Permissions;
use Carbon\CarbonImmutable;
use Database\Factories\RoleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property array<string, list<string>>|null $permissions
 * @property bool $full_access
 * @property bool $is_system
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['name', 'description', 'permissions'])]
class Role extends Model
{
    /** @use HasFactory<RoleFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'permissions' => 'array',
            'full_access' => 'boolean',
            'is_system' => 'boolean',
        ];
    }

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * Die Standardrolle für neue Benutzer.
     */
    public static function defaultRole(): ?self
    {
        return static::query()->where('is_system', true)->where('full_access', false)->first();
    }

    /**
     * Bringt eine Rechte-Map auf bekannte Bereiche und Abilities.
     *
     * Unbekannte Bereiche und Abilities fallen weg, und wer anlegen,
     * bearbeiten oder löschen darf, bekommt 'view' dazu. Übernommen aus
     * ArchStudio (Role::sanitizePermissions), dort projektbezogen.
     *
     * @param  array<string, mixed>  $permissions
     * @return array<string, list<string>>
     */
    public static function sanitizePermissions(array $permissions): array
    {
        $abilities = array_keys(Permissions::abilities());
        $sanitized = [];

        foreach (array_keys(Permissions::areas()) as $area) {
            $requested = $permissions[$area] ?? [];

            if (! is_array($requested)) {
                continue;
            }

            $granted = array_values(array_filter(
                $abilities,
                fn (string $ability) => in_array($ability, $requested, true),
            ));

            if ($granted !== [] && ! in_array('view', $granted, true)) {
                array_unshift($granted, 'view');
            }

            if ($granted !== []) {
                $sanitized[$area] = $granted;
            }
        }

        return $sanitized;
    }

    /**
     * Ob die Rolle ein Recht "<bereich>.<ability>" vergibt.
     */
    public function grants(string $permission): bool
    {
        if ($this->full_access) {
            return Permissions::isKnown($permission);
        }

        return in_array($permission, $this->permissionList(), true);
    }

    /**
     * Alle Rechte der Rolle als "<bereich>.<ability>".
     *
     * @return list<string>
     */
    public function permissionList(): array
    {
        if ($this->full_access) {
            return Permissions::all();
        }

        $list = [];

        foreach (static::sanitizePermissions($this->permissions ?? []) as $area => $abilities) {
            foreach ($abilities as $ability) {
                $list[] = "{$area}.{$ability}";
            }
        }

        return $list;
    }
}
