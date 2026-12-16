<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Paiement Mobile Money direct (sans passerelle) : réglages saisis par l'administration.
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->string('operator', 20)->unique();      // mtn | moov | celtiis
            $table->boolean('enabled')->default(false);
            $table->string('number', 20)->nullable();      // numéro officiel SOLIMA chez l'opérateur
            $table->string('holder', 120)->nullable();     // nom du titulaire affiché au donateur
            $table->text('instructions')->nullable();
            $table->string('ussd_template', 80);           // {numero} et {montant} remplacés ; jamais le code secret
            $table->timestamps();
        });

        // Modèles par défaut : Moov publie un raccourci avec numéro et montant ; MTN et Celtiis : menu principal seulement.
        DB::table('payment_methods')->insert([
            ['operator' => 'mtn', 'ussd_template' => '*880#', 'instructions' => "Choisissez « Envoi d'argent », puis envoyez le montant au numéro SOLIMA ci-dessus. Confirmez avec votre code secret.", 'created_at' => now(), 'updated_at' => now()],
            ['operator' => 'moov', 'ussd_template' => '*855*1*1*1*{numero}*{numero}*{montant}*', 'instructions' => 'Le numéro SOLIMA et le montant sont déjà saisis : tapez votre code secret à la suite, puis # et appelez.', 'created_at' => now(), 'updated_at' => now()],
            ['operator' => 'celtiis', 'ussd_template' => '*889#', 'instructions' => "Choisissez « Transfert d'argent », puis envoyez le montant au numéro SOLIMA ci-dessus. Confirmez avec votre code secret.", 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_methods');
    }
};
