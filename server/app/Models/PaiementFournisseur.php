<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class PaiementFournisseur extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','fournisseur_id','montant','methode','date_paiement'];
    protected $casts = ['date_paiement' => 'date', 'montant' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function fournisseur() { return $this->belongsTo(Fournisseur::class); }
}
