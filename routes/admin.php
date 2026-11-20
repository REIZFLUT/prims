<?php

use App\Http\Controllers\Admin\ProductAttributeController;
use App\Http\Controllers\Admin\ProductAttributeGroupController;
use App\Http\Controllers\Admin\ProductTypeController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

// Verwaltung. Jede Route prüft ihr Recht über die Rolle (Gate::before in
// AppServiceProvider); scopeBindings braucht es nicht, nichts ist verschachtelt.
Route::middleware(['auth'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('users', [UserController::class, 'index'])->name('users.index')->can('users.view');
    Route::post('users', [UserController::class, 'store'])->name('users.store')->can('users.create');
    Route::put('users/{user}', [UserController::class, 'update'])->name('users.update')->can('users.update');
    Route::delete('users/{user}', [UserController::class, 'destroy'])->name('users.destroy')->can('users.delete');
    Route::post('users/{user}/password-link', [UserController::class, 'sendPasswordLink'])
        ->middleware('throttle:6,1')
        ->name('users.password-link')
        ->can('users.update');

    Route::get('roles', [RoleController::class, 'index'])->name('roles.index')->can('roles.view');
    Route::post('roles', [RoleController::class, 'store'])->name('roles.store')->can('roles.create');
    Route::put('roles/{role}', [RoleController::class, 'update'])->name('roles.update')->can('roles.update');
    Route::delete('roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy')->can('roles.delete');

    // Produkt-Definitionen: Basistypen samt Zuordnung, Attributgruppen (Reiter
    // der Produktmaske) und Attribute. In ArchStudio liegen diese Routen hinter
    // der Admin-Middleware; hier hängen sie am Bereich product_definitions,
    // damit sich eine Rolle ohne Definitionsrechte bauen lässt.
    Route::get('product-types', [ProductTypeController::class, 'index'])->name('product-types.index')->can('product_definitions.view');
    Route::post('product-types', [ProductTypeController::class, 'store'])->name('product-types.store')->can('product_definitions.create');
    Route::put('product-types/{type}', [ProductTypeController::class, 'update'])->name('product-types.update')->can('product_definitions.update');
    Route::delete('product-types/{type}', [ProductTypeController::class, 'destroy'])->name('product-types.destroy')->can('product_definitions.delete');
    Route::put('product-types/{type}/assignments', [ProductTypeController::class, 'updateAssignments'])->name('product-types.assignments')->can('product_definitions.update');

    Route::get('product-attributes', [ProductAttributeController::class, 'index'])->name('product-attributes.index')->can('product_definitions.view');
    Route::post('product-attributes', [ProductAttributeController::class, 'store'])->name('product-attributes.store')->can('product_definitions.create');
    Route::post('product-attributes/reorder', [ProductAttributeController::class, 'reorder'])->name('product-attributes.reorder')->can('product_definitions.update');
    Route::put('product-attributes/{attribute}', [ProductAttributeController::class, 'update'])->name('product-attributes.update')->can('product_definitions.update');
    Route::delete('product-attributes/{attribute}', [ProductAttributeController::class, 'destroy'])->name('product-attributes.destroy')->can('product_definitions.delete');

    Route::post('product-attribute-groups', [ProductAttributeGroupController::class, 'store'])->name('product-attribute-groups.store')->can('product_definitions.create');
    Route::post('product-attribute-groups/reorder', [ProductAttributeGroupController::class, 'reorder'])->name('product-attribute-groups.reorder')->can('product_definitions.update');
    Route::put('product-attribute-groups/{group}', [ProductAttributeGroupController::class, 'update'])->name('product-attribute-groups.update')->can('product_definitions.update');
    Route::delete('product-attribute-groups/{group}', [ProductAttributeGroupController::class, 'destroy'])->name('product-attribute-groups.destroy')->can('product_definitions.delete');
});
