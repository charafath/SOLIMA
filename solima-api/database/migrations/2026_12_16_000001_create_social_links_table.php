<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Liens des pages officielles de SOLIMA, saisis par l'administration (un réseau absent n'est pas affiché).
        Schema::create('social_links', function (Blueprint $table) {
            $table->id();
            $table->string('network', 20)->unique();
            $table->string('url', 300);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('social_links');
    }
};
