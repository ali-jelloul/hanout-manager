<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('fournisseurs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained('shops')->cascadeOnDelete();
            $table->string('nom');
            $table->string('telephone')->nullable();
            $table->string('adresse')->nullable();
            $table->timestamps();
        });
        Schema::create('dette_fournisseurs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained('shops')->cascadeOnDelete();
            $table->foreignId('fournisseur_id')->constrained('fournisseurs')->cascadeOnDelete();
            $table->decimal('montant', 12, 2);
            $table->string('motif')->nullable();
            $table->date('date_dette');
            $table->timestamps();
        });
        Schema::create('paiement_fournisseurs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained('shops')->cascadeOnDelete();
            $table->foreignId('fournisseur_id')->constrained('fournisseurs')->cascadeOnDelete();
            $table->decimal('montant', 12, 2);
            $table->string('methode')->default('especes');
            $table->date('date_paiement');
            $table->timestamps();
        });
        Schema::create('depenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained('shops')->cascadeOnDelete();
            $table->string('libelle');
            $table->string('categorie')->default('autre');
            $table->decimal('montant', 12, 2);
            $table->date('date_depense');
            $table->text('note')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('depenses');
        Schema::dropIfExists('paiement_fournisseurs');
        Schema::dropIfExists('dette_fournisseurs');
        Schema::dropIfExists('fournisseurs');
    }
};
