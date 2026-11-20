<?php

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
});
