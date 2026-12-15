<?php

use App\Http\Controllers\Api\NewsMediaController;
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
