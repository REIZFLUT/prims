<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Attributwerte des Basisprodukts. `value` ist eine JSON-Spalte, damit
 * `table`-Attribute (Zeilen mit Spaltenwerten) und Mehrfachauswahlen hinein
 * passen. Ein leerer Wert löscht die Zeile — das ist die Mechanik hinter
 * „erben statt speichern" bei Varianten.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_attribute_values', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('attribute_id')->constrained('product_attributes')->cascadeOnDelete();
            $table->json('value')->nullable();
            $table->timestamps();

            $table->unique(['product_id', 'attribute_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_attribute_values');
    }
};
