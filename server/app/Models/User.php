<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = ['name', 'email', 'password', 'role', 'shop_id'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function shop() { return $this->belongsTo(Shop::class); }
    public function isAdmin(): bool { return $this->role === 'admin'; }
    public function isVendeur(): bool { return $this->role === 'vendeur'; }
    public function isLecteur(): bool { return $this->role === 'lecteur'; }
}
