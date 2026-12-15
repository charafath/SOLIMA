<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('missions', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('location');                          // ex. Parakou
            $table->string('host_structure')->nullable();        // ex. Centre de Promotion Sociale des Aveugles
            $table->date('starts_on');
            $table->date('ends_on');
            $table->string('status', 20)->default('planned');    // planned | ongoing | done
            $table->text('summary')->nullable();
            $table->boolean('is_public')->default(false);        // visible sur le portail
            $table->timestamps();
        });

        // Affectation des bénévoles validés + suivi des documents de voyage
        Schema::create('mission_volunteers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mission_id')->constrained()->cascadeOnDelete();
            $table->foreignId('volunteer_application_id')->constrained()->cascadeOnDelete();
            $table->string('role', 40)->nullable();
            $table->string('visa_status', 20)->nullable();
            $table->boolean('mission_order_issued')->default(false);
            $table->timestamps();
            $table->unique(['mission_id', 'volunteer_application_id']);
        });

        // Compteurs d'impact administrables de la page d'accueil
        Schema::create('impact_counters', function (Blueprint $table) {
            $table->id();
            $table->string('key', 40)->unique();                 // patients, sessions, missions
            $table->string('label');
            $table->unsignedInteger('value')->default(0);
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });

        // Rapports moraux, bilans financiers, statuts
        Schema::create('public_documents', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('category', 30);                      // rapport_moral | bilan_financier | statuts
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('file_path');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('public_documents');
        Schema::dropIfExists('impact_counters');
        Schema::dropIfExists('mission_volunteers');
        Schema::dropIfExists('missions');
    }
};
