<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Die beiden Systemrollen werden hier angelegt und nicht in einem Seeder,
     * damit sie in jeder Installation existieren – auch in Produktion, wo
     * niemand seedet.
     */
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->text('description')->nullable();
            $table->json('permissions')->nullable();
            $table->boolean('full_access')->default(false);
            $table->boolean('is_system')->default(false);
            $table->timestamps();
        });

        $now = now();

        DB::table('roles')->insert([
            [
                'name' => 'Administrator',
                'description' => 'Vollzugriff auf alle Bereiche, unabhängig von der Rechtematrix.',
                'permissions' => json_encode([]),
                'full_access' => true,
                'is_system' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Benutzer',
                'description' => 'Standardrolle für neue Benutzer.',
                'permissions' => json_encode([]),
                'full_access' => false,
                'is_system' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('roles');
    }
};
