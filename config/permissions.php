<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Abilities
    |--------------------------------------------------------------------------
    |
    | Die vier Rechte, die eine Rolle je Bereich vergeben kann. Ein Recht wird
    | im Code als "<bereich>.<ability>" geprüft, z. B. Gate::allows('users.update')
    | oder ->can('users.update') an der Route.
    |
    | 'view' ist die Grundvoraussetzung: Wer anlegen, bearbeiten oder löschen
    | darf, darf immer auch sehen (Role::sanitizePermissions ergänzt es).
    |
    */

    'abilities' => [
        'view' => 'Sehen',
        'create' => 'Anlegen',
        'update' => 'Bearbeiten',
        'delete' => 'Löschen',
    ],

    /*
    |--------------------------------------------------------------------------
    | Bereiche
    |--------------------------------------------------------------------------
    |
    | Reihenfolge = Reihenfolge in der Rechtematrix. Ein neuer Bereich braucht
    | keine Migration: Rollen speichern ihre Rechte als JSON, unbekannte
    | Schlüssel werden beim Speichern verworfen.
    |
    */

    'areas' => [
        'users' => 'Benutzer',
        'roles' => 'Rollen',
        // Globale Stammdaten: Produkte, ihre Varianten und die Attributwerte.
        'products' => 'Produkte',
        // Was ein Produkt an Feldern hat: Basistypen samt Zuordnung, Gruppen, Attribute.
        'product_definitions' => 'Produkt-Definitionen',
    ],

];
