<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DailyNoteController;
use App\Http\Controllers\NoteCatalogController;
use App\Http\Controllers\NoteController;
use App\Http\Controllers\NoteLinkController;
use App\Http\Controllers\NoteShareController;
use App\Http\Controllers\PreferenceController;
use App\Http\Controllers\SharedNoteController;
use App\Http\Controllers\TagController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::prefix('auth')->group(function (): void {
        Route::post('register', [AuthController::class, 'register'])
            ->middleware(['guest', 'throttle:6,1']);

        Route::post('login', [AuthController::class, 'login'])
            ->middleware(['guest', 'throttle:6,1']);

        Route::middleware('auth:sanctum')->group(function (): void {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
        });
    });

    // Public, read-only and rate-limited. Invalid tokens return a generic 404.
    Route::get('shared/{token}', [SharedNoteController::class, 'show'])
        ->middleware('throttle:30,1');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('tags', [TagController::class, 'index']);
        Route::get('note-types', [NoteCatalogController::class, 'types']);
        Route::get('templates', [NoteCatalogController::class, 'templates']);

        Route::get('preferences', [PreferenceController::class, 'index']);
        Route::put('preferences', [PreferenceController::class, 'update']);

        Route::post('daily-notes', [DailyNoteController::class, 'store']);

        Route::apiResource('notes', NoteController::class);

        Route::post('notes/{note}/archive', [NoteController::class, 'archive']);
        Route::post('notes/{note}/restore', [NoteController::class, 'restore']);
        Route::post('notes/{note}/links', [NoteLinkController::class, 'store']);
        Route::delete('notes/{note}/links/{target}', [NoteLinkController::class, 'destroy']);
        Route::get('notes/{note}/related', [NoteLinkController::class, 'related']);

        Route::get('notes/{note}/shares', [NoteShareController::class, 'index']);
        Route::post('notes/{note}/shares', [NoteShareController::class, 'store']);
        Route::delete('notes/{note}/shares/{share}', [NoteShareController::class, 'destroy']);
    });
});
