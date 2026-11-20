<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Attributgruppen sind die Reiter der Produktmaske. Ein Attribut gehört
 * höchstens einer Gruppe; ohne Gruppe erscheint es im Reiter „Allgemein".
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_attribute_groups', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('label');
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_attribute_groups');
    }
};
