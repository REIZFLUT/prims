<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Zuordnung Basistyp → Gruppen: das definierte Set an Gruppen, die ein Typ
 * führt. Eine Gruppe darf in mehreren Typen hängen (mit jeweils anderer
 * Attributauswahl).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_type_attribute_group', function (Blueprint $table) {
            $table->foreignId('product_type_id')->constrained()->cascadeOnDelete();
            $table->foreignId('group_id')->constrained('product_attribute_groups')->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['product_type_id', 'group_id']);
            // Der Primärschlüssel beginnt mit product_type_id; für „in welchen
            // Typen steckt diese Gruppe?" wird nach group_id gesucht.
            $table->index('group_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_type_attribute_group');
    }
};
