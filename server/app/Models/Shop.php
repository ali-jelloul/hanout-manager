<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Shop extends Model {
    use HasFactory;
    protected $fillable = ['nom','proprietaire','telephone','adresse','ville'];
    public function users() { return $this->hasMany(User::class); }
    public function clients() { return $this->hasMany(Client::class); }
    public function produits() { return $this->hasMany(Produit::class); }
    public function ventes() { return $this->hasMany(Vente::class); }
    public function fournisseurs() { return $this->hasMany(Fournisseur::class); }
    public function depenses() { return $this->hasMany(Depense::class); }
}
