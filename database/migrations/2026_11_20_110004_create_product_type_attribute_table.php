<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Zuordnung Basistyp → Attribute, einzeln wählbar. Regel, die der Server
 * durchsetzt: ein Attribut lässt sich einem Typ nur zuordnen, wenn seine
 * Gruppe dem Typ ebenfalls zugeordnet ist (`attributes.*.group_id null` =
 * Attribut ohne Gruppe, im Reiter „Allgemein").
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_type_attribute', function (Blueprint $table) {
            $table->foreignId('product_type_id')->constrained()->cascadeOnDelete();
            $table->foreignId('attribute_id')->constrained('product_attributes')->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['product_type_id', 'attribute_id']);
            $table->index('attribute_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_type_attribute');
    }
};
