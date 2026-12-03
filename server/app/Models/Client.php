<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Client extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','nom','telephone','adresse','notes'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function dettes() { return $this->hasMany(Dette::class); }
    public function paiements() { return $this->hasMany(PaiementClient::class); }
    public function ventes() { return $this->hasMany(Vente::class); }
    public function totalDettes(): float { return (float) $this->dettes()->sum('montant'); }
    public function totalPaiements(): float { return (float) $this->paiements()->sum('montant'); }
    public function solde(): float { return round($this->totalDettes() - $this->totalPaiements(), 2); }
    public function toApiArray(): array {
        $d = $this->totalDettes(); $p = $this->totalPaiements();
        return array_merge($this->toArray(), [
            'total_dettes' => $d, 'total_paiements' => $p, 'solde' => round($d - $p, 2),
        ]);
    }
}
