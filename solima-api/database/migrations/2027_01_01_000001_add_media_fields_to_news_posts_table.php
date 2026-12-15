<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('news_posts', function (Blueprint $table) {
            if (!Schema::hasColumn('news_posts', 'media_type')) {
                $table->string('media_type')->default('image')->after('excerpt');
            }
            if (!Schema::hasColumn('news_posts', 'video_url')) {
                $table->string('video_url')->nullable()->after('media_type');
            }
            if (!Schema::hasColumn('news_posts', 'gallery_urls')) {
                $table->json('gallery_urls')->nullable()->after('video_url');
            }
        });
    }

    public function down(): void
    {
        Schema::table('news_posts', function (Blueprint $table) {
            foreach (['media_type', 'video_url', 'gallery_urls'] as $col) {
                if (Schema::hasColumn('news_posts', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
