<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class Produit extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','nom','categorie','prix_achat','prix_vente','stock','seuil_alerte','code_barres'];
    protected $casts = ['prix_achat' => 'float', 'prix_vente' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function getEnAlerteAttribute(): bool { return $this->stock <= $this->seuil_alerte; }
    protected $appends = ['en_alerte'];
}
