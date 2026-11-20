<?php

namespace App\Support;

/**
 * Lesezugriff auf config/permissions.php.
 *
 * Ein Recht hat die Form "<bereich>.<ability>". Alles, was nicht in dieser
 * Form aus der Konfiguration kommt, ist kein Rollenrecht und wird vom
 * Gate::before-Hook nicht beantwortet.
 */
class Permissions
{
    /**
     * @return array<string, string>
     */
    public static function abilities(): array
    {
        return config('permissions.abilities', []);
    }

    /**
     * @return array<string, string>
     */
    public static function areas(): array
    {
        return config('permissions.areas', []);
    }

    /**
     * Alle bekannten Rechte als "<bereich>.<ability>".
     *
     * @return list<string>
     */
    public static function all(): array
    {
        $all = [];

        foreach (array_keys(static::areas()) as $area) {
            foreach (array_keys(static::abilities()) as $ability) {
                $all[] = "{$area}.{$ability}";
            }
        }

        return $all;
    }

    public static function isKnown(string $permission): bool
    {
        return in_array($permission, static::all(), true);
    }
}
