<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('newsletter_subscribers', function (Blueprint $table) {
            $table->id();
            $table->string('email')->unique();
            $table->string('token', 64)->unique();      // lien de confirmation et de désinscription
            $table->timestamp('consented_at');           // case cochée par l'internaute (preuve RGPD)
            $table->timestamp('confirmed_at')->nullable(); // double opt-in : rien n'est envoyé avant confirmation
            $table->timestamp('unsubscribed_at')->nullable();
            $table->timestamps();
        });

        Schema::table('news_posts', function (Blueprint $table) {
            // Une actualité n'est envoyée aux abonnés qu'une seule fois, même si elle est masquée puis republiée.
            $table->timestamp('newsletter_sent_at')->nullable();
        });
        // Les actualités déjà en ligne ne sont pas renvoyées aux futurs abonnés.
        DB::table('news_posts')->where('is_published', true)->update(['newsletter_sent_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('news_posts', fn (Blueprint $table) => $table->dropColumn('newsletter_sent_at'));
        Schema::dropIfExists('newsletter_subscribers');
    }
};
