<?php

use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\MailDiagnosticController;
use App\Http\Controllers\Api\PaymentMethodController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ContentAdminController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\BeneficiaryController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\MissionController;
use App\Http\Controllers\Api\PartnerApplicationController;
use App\Http\Controllers\Api\PaymentWebhookController;
use App\Http\Controllers\Api\PublicContentController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\StockController;
use App\Http\Controllers\Api\SyncController;
use App\Http\Controllers\Api\VolunteerApplicationController;
use App\Http\Controllers\Api\NewsletterController;
use Illuminate\Support\Facades\Route;

Route::get('/public/counters', [PublicContentController::class, 'counters']);
Route::get('/public/missions', [PublicContentController::class, 'missions']);
Route::get('/public/news', [PublicContentController::class, 'news']);
Route::get('/public/documents', [PublicContentController::class, 'documents']);
Route::get('/public/socials', [PublicContentController::class, 'socials']);
Route::get('/public/payment-methods', [PaymentMethodController::class, 'publicIndex']);

Route::middleware('throttle:10,1')->group(function () {
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/donations', [DonationController::class, 'store']);
    Route::post('/donations/pledge', [DonationController::class, 'pledge']);
    Route::post('/volunteer-applications', [VolunteerApplicationController::class, 'store']);

    // Actualités par e-mail : inscription (double opt-in), confirmation, désinscription en un clic.
    Route::post('/public/newsletter', [NewsletterController::class, 'subscribe']);
    Route::post('/public/newsletter/confirm', [NewsletterController::class, 'confirm']);
    Route::post('/public/newsletter/unsubscribe', [NewsletterController::class, 'unsubscribe']);

    // Inscription publique des partenaires
    Route::post('/partner-applications', [PartnerApplicationController::class, 'store']);
});

Route::get('/donations/{reference}', [DonationController::class, 'show']);

Route::post('/webhooks/{provider}', [PaymentWebhookController::class, 'handle'])
    ->middleware('throttle:60,1');

Route::middleware(['auth:sanctum', 'active', 'throttle:120,1'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/password', [AuthController::class, 'changePassword'])->middleware('throttle:10,1');
    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    Route::middleware('role:Super-Admin|administrateur')->group(function () {
        Route::get('/admin/users', [AdminUserController::class, 'index']);
        Route::post('/admin/users', [AdminUserController::class, 'store']);
        Route::patch('/admin/users/{user}', [AdminUserController::class, 'update']);
        Route::get('/admin/payment-methods', [PaymentMethodController::class, 'index']);
        Route::put('/admin/payment-methods/{operator}', [PaymentMethodController::class, 'update']);
        Route::get('/admin/mail-status', [MailDiagnosticController::class, 'status']);
        Route::post('/admin/mail-test', [MailDiagnosticController::class, 'test']);
    });

    // Contenu public du site : administration et secrétariat.
    Route::middleware('role:Super-Admin|administrateur|secretaire')->prefix('admin/content')->group(function () {
        Route::get('/', [ContentAdminController::class, 'index']);
        Route::put('/counters/{key}', [ContentAdminController::class, 'updateCounter']);
        Route::put('/socials/{network}', [ContentAdminController::class, 'updateSocial']);
        Route::post('/documents', [ContentAdminController::class, 'storeDocument']);
        Route::delete('/documents/{document}', [ContentAdminController::class, 'destroyDocument']);
        Route::patch('/missions/{mission}', [ContentAdminController::class, 'toggleMission']);
        Route::patch('/news/{post}', [ContentAdminController::class, 'toggleNews']);
    });
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::post('/sync/push', [SyncController::class, 'push'])
        ->middleware('role:Super-Admin|Coordinateur Mission|Personnel Médical|Logisticien');

    Route::get('/beneficiaries', [BeneficiaryController::class, 'index'])
        ->middleware('role:Super-Admin|Coordinateur Mission|Personnel Médical');
    Route::post('/beneficiaries', [BeneficiaryController::class, 'store'])
        ->middleware('role:Super-Admin|Personnel Médical');

    Route::get('/stocks', [StockController::class, 'index'])
        ->middleware('role:Super-Admin|Coordinateur Mission|Personnel Médical|Logisticien');
    Route::post('/stocks/items', [StockController::class, 'storeItem'])
        ->middleware('role:Super-Admin|Logisticien');
    Route::post('/stocks/movements', [StockController::class, 'recordMovement'])
        ->middleware('role:Super-Admin|Personnel Médical|Logisticien');

    Route::get('/missions', [MissionController::class, 'index'])
        ->middleware('role:Super-Admin|Coordinateur Mission|Personnel Médical|Logisticien');
    Route::post('/missions', [MissionController::class, 'store'])
        ->middleware('role:Super-Admin|Coordinateur Mission|administrateur|secretaire');
    Route::post('/missions/{mission}/volunteers', [MissionController::class, 'assignVolunteer'])
        ->middleware('role:Super-Admin|Coordinateur Mission');

    Route::get('/volunteer-applications', [VolunteerApplicationController::class, 'index'])
        ->middleware('role:Super-Admin|Coordinateur Mission|administrateur');
    Route::patch('/volunteer-applications/{application}/status', [VolunteerApplicationController::class, 'updateStatus'])
        ->middleware('role:Super-Admin|Coordinateur Mission|administrateur|directeur_general');
    Route::get('/volunteer-applications/{application}/documents/{type}', [VolunteerApplicationController::class, 'document'])
        ->middleware('role:Super-Admin|Coordinateur Mission|administrateur');
    Route::delete('/volunteer-applications/{application}', [VolunteerApplicationController::class, 'destroy'])
        ->middleware('role:Super-Admin');

    // Gestion des demandes partenaires
    Route::get('/partner-applications', [PartnerApplicationController::class, 'index'])
        ->middleware('role:Super-Admin|administrateur|directeur_general');
    
    Route::get('/donations', [DonationController::class, 'index'])
        ->middleware('role:Super-Admin|Coordinateur Mission|administrateur|tresoriere');
    Route::patch('/donations/{donation}/settle', [DonationController::class, 'settle'])
        ->middleware('role:Super-Admin|administrateur|tresoriere');

    Route::get('/reports/csv/{type}', [ReportController::class, 'exportCsv'])
        ->middleware('role:Super-Admin|Coordinateur Mission|Logisticien|administrateur|tresoriere');
    Route::get('/reports/pdf/summary', [ReportController::class, 'exportPdfSummary'])
        ->middleware('role:Super-Admin|Coordinateur Mission|administrateur');
});

// Module médias (photos, galeries, vidéos)
require __DIR__.'/media_routes.php';
