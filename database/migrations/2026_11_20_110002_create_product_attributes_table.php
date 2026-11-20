<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Die globalen Attributdefinitionen. `key` ist global eindeutig: dasselbe
 * Attribut in mehreren Basistypen zu verwenden ist genau die gewollte
 * Überschneidung — ein zweites Attribut mit gleichem Label wäre die falsche
 * Antwort darauf.
 *
 * `applies_to` unterscheidet Attribute des Basisprodukts (werden an Varianten
 * vererbt) von reinen Variantenattributen. `type` enthält bereits die
 * vollständige Werteliste inklusive `table`; ein `->change()` auf ein enum ist
 * in SQLite nur mit der kompletten Liste möglich (siehe Skill-Fallstricke).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_attributes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->nullable()->constrained('product_attribute_groups')->nullOnDelete();
            $table->string('key')->unique();
            $table->string('label');
            $table->text('description')->nullable();
            $table->enum('type', ['text', 'textarea', 'integer', 'decimal', 'boolean', 'date', 'datetime', 'url', 'select', 'multiselect', 'table'])->default('text');
            $table->json('options')->nullable();
            $table->string('unit')->nullable();
            $table->enum('applies_to', ['product', 'variant'])->default('product');
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_attributes');
    }
};
