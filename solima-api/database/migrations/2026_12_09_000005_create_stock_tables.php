<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category', 30);                      // medicament | consommable | orthopedie
            $table->string('unit', 20)->default('unité');
            $table->unsignedInteger('alert_threshold')->default(0); // seuil critique
            $table->timestamps();
        });

        // Traçabilité par numéro de lot + date de péremption
        Schema::create('stock_lots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_item_id')->constrained()->cascadeOnDelete();
            $table->string('lot_number', 60);
            $table->date('expires_on')->nullable();
            $table->integer('quantity')->default(0);
            $table->timestamps();
            $table->unique(['stock_item_id', 'lot_number']);
        });

        // Entrées / sorties, rattachées à une mission
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->uuid('client_uuid')->unique();               // sync hors-ligne idempotente
            $table->foreignId('stock_lot_id')->constrained()->cascadeOnDelete();
            $table->foreignId('mission_id')->nullable()->constrained()->nullOnDelete();
            $table->string('direction', 3);                      // in | out
            $table->unsignedInteger('quantity');
            $table->string('note')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('recorded_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('stock_lots');
        Schema::dropIfExists('stock_items');
    }
};
