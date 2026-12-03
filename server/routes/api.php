<?php
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DepenseController;
use App\Http\Controllers\Api\EquipeController;
use App\Http\Controllers\Api\FournisseurController;
use App\Http\Controllers\Api\ProduitController;
use App\Http\Controllers\Api\RelanceController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\VenteController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::put('/auth/password', [AuthController::class, 'changePassword']);

    // Lecture : tous les rôles
    Route::get('/clients', [ClientController::class, 'index']);
    Route::get('/clients/{id}', [ClientController::class, 'show']);
    Route::get('/clients/{id}/mouvements', [ClientController::class, 'mouvements']);
    Route::get('/relances', [RelanceController::class, 'index']);
    Route::get('/produits', [ProduitController::class, 'index']);
    Route::get('/produits/alertes', [ProduitController::class, 'alertes']);
    Route::get('/produits/{id}', [ProduitController::class, 'show']);
    Route::get('/ventes', [VenteController::class, 'index']);
    Route::get('/ventes/{id}', [VenteController::class, 'show']);
    Route::get('/caisse/jour', [VenteController::class, 'jour']);
    Route::get('/fournisseurs', [FournisseurController::class, 'index']);
    Route::get('/fournisseurs/{id}', [FournisseurController::class, 'show']);
    Route::get('/depenses', [DepenseController::class, 'index']);
    Route::get('/depenses/totaux', [DepenseController::class, 'totaux']);
    Route::get('/depenses/{id}', [DepenseController::class, 'show']);
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/settings/shop', [SettingsController::class, 'show']);

    // Travail quotidien : admin + vendeur
    Route::middleware('role:admin,vendeur')->group(function () {
        Route::post('/clients', [ClientController::class, 'store']);
        Route::put('/clients/{id}', [ClientController::class, 'update']);
        Route::post('/clients/{id}/dettes', [ClientController::class, 'addDette']);
        Route::post('/clients/{id}/paiements', [ClientController::class, 'addPaiement']);
        Route::post('/produits', [ProduitController::class, 'store']);
        Route::put('/produits/{id}', [ProduitController::class, 'update']);
        Route::post('/ventes', [VenteController::class, 'store']);
        Route::post('/fournisseurs', [FournisseurController::class, 'store']);
        Route::put('/fournisseurs/{id}', [FournisseurController::class, 'update']);
        Route::post('/fournisseurs/{id}/dettes', [FournisseurController::class, 'addDette']);
        Route::post('/fournisseurs/{id}/paiements', [FournisseurController::class, 'addPaiement']);
        Route::post('/depenses', [DepenseController::class, 'store']);
        Route::put('/depenses/{id}', [DepenseController::class, 'update']);
    });

    // Suppressions : admin uniquement
    Route::middleware('role:admin')->group(function () {
        Route::delete('/clients/{id}', [ClientController::class, 'destroy']);
        Route::delete('/produits/{id}', [ProduitController::class, 'destroy']);
        Route::delete('/fournisseurs/{id}', [FournisseurController::class, 'destroy']);
        Route::delete('/depenses/{id}', [DepenseController::class, 'destroy']);
        Route::put('/settings/shop', [SettingsController::class, 'update']);
        Route::get('/equipe', [EquipeController::class, 'index']);
        Route::post('/equipe', [EquipeController::class, 'store']);
        Route::put('/equipe/{id}', [EquipeController::class, 'update']);
        Route::delete('/equipe/{id}', [EquipeController::class, 'destroy']);
    });
});
