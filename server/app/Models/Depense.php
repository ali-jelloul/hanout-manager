<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class Depense extends Model {
    use HasFactory;
    protected $fillable = ['shop_id','libelle','categorie','montant','date_depense','note'];
    protected $casts = ['date_depense' => 'date', 'montant' => 'float'];
    public function shop() { return $this->belongsTo(Shop::class); }
}
