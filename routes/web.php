<?php

use Illuminate\Support\Facades\Route;

// Keine Startseite: Gäste landen über die auth-Middleware beim Login.
Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';
