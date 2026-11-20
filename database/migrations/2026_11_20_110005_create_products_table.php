<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Produkte sind globale Stammdaten (kein project_id wie in ArchStudio). Ein
 * Produkt hat genau einen Basistyp; `restrictOnDelete` ist die Sicherung gegen
 * das Löschen eines noch benutzten Typs — die freundliche Meldung liefert der
 * Controller, der Fremdschlüssel ist der Notausgang.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_type_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('sku')->nullable();
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
