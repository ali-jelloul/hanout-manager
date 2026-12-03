<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class Vente extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','client_id','total','paiement','date_vente'];
    protected $casts = ['date_vente' => 'date', 'total' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function client() { return $this->belongsTo(Client::class); }
    public function lignes() { return $this->hasMany(VenteLigne::class); }
}
