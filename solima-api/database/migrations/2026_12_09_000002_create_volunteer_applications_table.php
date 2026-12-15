<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('volunteer_applications', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20)->default('volunteer');   // volunteer | partner
            $table->string('full_name');
            $table->string('email');
            $table->string('phone')->nullable();
            $table->string('profession', 60);                   // médecin, kiné, infirmier, ...
            $table->string('country', 60)->nullable();
            $table->json('availabilities')->nullable();         // périodes proposées
            $table->text('motivation')->nullable();
            $table->string('cv_path')->nullable();              // disque R2/S3
            $table->string('diploma_path')->nullable();
            $table->string('status', 20)->default('received');  // received | reviewing | accepted | rejected
            $table->boolean('consent_given');                   // RGPD : obligatoire
            $table->timestamp('consent_at')->nullable();
            $table->timestamps();
            $table->softDeletes();                              // droit à l'effacement
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('volunteer_applications');
    }
};
