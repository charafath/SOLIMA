<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Séparation stricte identité civile / données cliniques (cahier des charges §5).
        // Les colonnes chiffrées sont de type TEXT : le contenu chiffré par Crypt est plus long que la valeur claire.
        Schema::create('beneficiaries', function (Blueprint $table) {
            $table->id();
            $table->uuid('client_uuid')->unique();               // généré hors-ligne : sync idempotente
            $table->string('patient_code', 20)->unique();        // code anonymisé, seul lien visible
            $table->foreignId('mission_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('age')->nullable();
            $table->string('sex', 1)->nullable();                // M | F
            $table->string('host_structure')->nullable();
            $table->text('diagnosis')->nullable();               // chiffré (cast 'encrypted')
            $table->text('care_acts')->nullable();               // chiffré : actes de soins / séances
            $table->text('medical_referral')->nullable();        // chiffré : orientation médicale
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('recorded_at')->nullable();        // horodatage saisi hors-ligne
            $table->timestamps();
        });

        // Table séparée, accès restreint (rôle Personnel Médical / Super-Admin)
        Schema::create('beneficiary_identities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('beneficiary_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('full_name');                           // chiffré
            $table->text('phone')->nullable();                   // chiffré
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('beneficiary_identities');
        Schema::dropIfExists('beneficiaries');
    }
};
