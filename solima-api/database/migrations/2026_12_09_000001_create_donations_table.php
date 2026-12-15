<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Dons Mobile Money (flux local). Les dons carte (HelloAsso) sont gérés côté HelloAsso,
        // on ne stocke qu'une copie de suivi si besoin (provider = 'helloasso').
        Schema::create('donations', function (Blueprint $table) {
            $table->id();
            $table->uuid('reference')->unique();
            $table->string('provider', 20);                 // fedapay | kkiapay | helloasso
            $table->string('operator', 20)->nullable();     // mtn | moov | celtiis
            $table->unsignedInteger('amount');              // en unité mineure : XOF n'a pas de décimales
            $table->string('currency', 3)->default('XOF');
            $table->string('status', 20)->default('pending'); // pending | approved | declined | canceled
            $table->string('donor_name')->nullable();
            $table->string('donor_email')->nullable();
            $table->string('donor_phone')->nullable();
            $table->string('provider_transaction_id')->nullable()->index();
            $table->boolean('consent_given')->default(false);   // RGPD
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donations');
    }
};
