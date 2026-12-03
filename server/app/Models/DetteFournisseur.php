<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class DetteFournisseur extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','fournisseur_id','montant','motif','date_dette'];
    protected $casts = ['date_dette' => 'date', 'montant' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function fournisseur() { return $this->belongsTo(Fournisseur::class); }
}
