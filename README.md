# PRIMS

Production Information Management System. Laravel 13, Inertia 3, React 19, TypeScript, SQLite.

## Einrichten

```bash
composer install
cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate
npm ci && npm run build
php artisan prims:admin admin@example.com   # ersten Admin anlegen
```

Benutzer, Rollen und Rechte sind in [CLAUDE.md](CLAUDE.md) beschrieben.
