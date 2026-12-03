<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class Dette extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','client_id','montant','motif','date_dette'];
    protected $casts = ['date_dette' => 'date', 'montant' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
    public function client() { return $this->belongsTo(Client::class); }
}
