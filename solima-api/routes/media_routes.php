<?php

use App\Http\Controllers\Api\NewsMediaController;
use App\Http\Controllers\Api\SiteMediaController;
use Illuminate\Support\Facades\Route;

// Chargé depuis routes/api.php (préfixe /api appliqué automatiquement).

// Fil public : photos, galeries et vidéos des actions terrain.
Route::get('/public/media-feed', [NewsMediaController::class, 'index']);

// Publication : réservée aux membres connectés de l'équipe (token Sanctum + rôle).
Route::middleware(['auth:sanctum', 'active', 'throttle:30,1', 'role:Super-Admin|Coordinateur Mission|Personnel Médical|Logisticien|administrateur|secretaire'])
    ->post('/media-posts', [NewsMediaController::class, 'store']);

// Suppression : coordination uniquement.
Route::middleware(['auth:sanctum', 'active', 'throttle:30,1', 'role:Super-Admin|Coordinateur Mission|administrateur|secretaire'])
    ->delete('/media-posts/{post}', [NewsMediaController::class, 'destroy']);

// Modification (POST : l'envoi multipart d'une nouvelle image ne passe pas en PUT côté PHP).
Route::middleware(['auth:sanctum', 'active', 'throttle:30,1', 'role:Super-Admin|Coordinateur Mission|administrateur|secretaire'])
    ->post('/media-posts/{post}', [NewsMediaController::class, 'update']);

// Photos gardées dans la base de données (MEDIA_DISK=database).
Route::get('/media-files/{path}', [SiteMediaController::class, 'file'])->where('path', '[A-Za-z0-9/_.-]+');

// Emplacements d'images du site et commentaires du public.
Route::get('/public/site-slots', [SiteMediaController::class, 'slots']);
Route::get('/public/media-posts/{post}/comments', [SiteMediaController::class, 'comments']);
Route::middleware('throttle:5,10')->post('/public/media-posts/{post}/comments', [SiteMediaController::class, 'comment']);

Route::middleware(['auth:sanctum', 'active', 'throttle:60,1', 'role:Super-Admin|administrateur|secretaire'])->group(function () {
    Route::post('/admin/site-slots/{key}', [SiteMediaController::class, 'updateSlot']);
    Route::delete('/admin/site-slots/{key}', [SiteMediaController::class, 'resetSlot']);
    Route::get('/admin/media-comments', [SiteMediaController::class, 'pendingComments']);
    Route::patch('/admin/media-comments/{comment}', [SiteMediaController::class, 'moderate'])->whereNumber('comment');
});
