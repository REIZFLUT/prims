<?php

use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductVariantController;
use Illuminate\Support\Facades\Route;

// Keine Startseite: Gäste landen über die auth-Middleware beim Login.
Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // Produkte sind globale Stammdaten — anders als in ArchStudio hängen sie an
    // keinem Projekt. Ein Produkt hat genau einen Basistyp; welcher Reiter und
    // welche Attribute sichtbar sind, folgt aus dem Typ. Varianten liegen unter
    // ihrem Produkt; scopeBindings verhindert, dass eine Variante über die id
    // eines fremden Produkts erreichbar wird.
    Route::get('products', [ProductController::class, 'index'])->name('products.index')->can('products.view');
    Route::post('products', [ProductController::class, 'store'])->name('products.store')->can('products.create');
    Route::get('products/{product}', [ProductController::class, 'show'])->name('products.show')->can('products.view');
    Route::put('products/{product}', [ProductController::class, 'update'])->name('products.update')->can('products.update');
    Route::delete('products/{product}', [ProductController::class, 'destroy'])->name('products.destroy')->can('products.delete');
    Route::put('products/{product}/attributes', [ProductController::class, 'updateAttributes'])->name('products.attributes')->can('products.update');

    Route::prefix('products/{product}/variants')->scopeBindings()->group(function () {
        Route::post('/', [ProductVariantController::class, 'store'])->name('products.variants.store')->can('products.create');
        Route::put('{variant}', [ProductVariantController::class, 'update'])->name('products.variants.update')->can('products.update');
        Route::delete('{variant}', [ProductVariantController::class, 'destroy'])->name('products.variants.destroy')->can('products.delete');
        Route::put('{variant}/attributes', [ProductVariantController::class, 'updateAttributes'])->name('products.variants.attributes')->can('products.update');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';
