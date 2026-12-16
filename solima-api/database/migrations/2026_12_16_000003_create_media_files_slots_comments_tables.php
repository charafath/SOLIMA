<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Fichiers du disque « database » (photos publiées), conservés malgré les redéploiements Render.
        Schema::create('media_files', function (Blueprint $table) {
            $table->id();
            $table->string('path', 255)->unique();
            $table->string('mime', 100);
            $table->unsignedInteger('size');
            $table->longText('data'); // contenu en base64
            $table->timestamps();
        });

        // Emplacements d'images du site (diaporama d'accueil, cartes, bandeaux de pages) choisis par la secrétaire.
        Schema::create('site_slots', function (Blueprint $table) {
            $table->id();
            $table->string('key', 40)->unique();
            $table->string('image_path', 500);
            $table->boolean('owned')->default(false); // fichier envoyé pour cet emplacement (supprimé quand on le remplace)
            $table->string('alt', 160)->nullable();
            $table->timestamps();
        });

        // Commentaires du public sur les photos et vidéos : affichés seulement après validation.
        Schema::create('media_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('news_post_id')->constrained('news_posts')->cascadeOnDelete();
            $table->string('author_name', 60);
            $table->text('body');
            $table->string('status', 10)->default('pending')->index(); // pending | approved
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media_comments');
        Schema::dropIfExists('site_slots');
        Schema::dropIfExists('media_files');
    }
};
