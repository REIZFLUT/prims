<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Produkt-Basistypen. Anders als in ArchStudio, wo alle Produkte eines Projekts
 * dieselbe Attributmaske tragen, bekommt hier jeder Typ sein eigenes Set an
 * Gruppen und Attributen (siehe product_type_attribute_group/_attribute).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_types', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('label');
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_types');
    }
};
