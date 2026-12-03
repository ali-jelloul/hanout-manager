<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class PaiementClient extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','client_id','montant','methode','date_paiement','note'];
    protected $casts = ['date_paiement' => 'date', 'montant' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function client() { return $this->belongsTo(Client::class); }
}
