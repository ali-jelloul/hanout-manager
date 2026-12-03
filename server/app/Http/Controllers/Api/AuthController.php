<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'shop.nom' => 'required|string|max:255',
            'shop.proprietaire' => 'required|string|max:255',
            'shop.telephone' => 'nullable|string|max:50',
            'shop.adresse' => 'nullable|string|max:255',
            'shop.ville' => 'nullable|string|max:255',
            'user.name' => 'required|string|max:255',
            'user.email' => 'required|string|email|max:255|unique:users,email',
            'user.password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $result = DB::transaction(function () use ($data) {
            $shop = Shop::create($data['shop']);
            $user = User::create([
                'name' => $data['user']['name'],
                'email' => $data['user']['email'],
                'password' => $data['user']['password'],
                'role' => 'admin',
                'shop_id' => $shop->id,
            ]);
            return [$shop, $user];
        });
        [$shop, $user] = $result;

        return response()->json([
            'user' => $user,
            'shop' => $shop,
            'token' => $user->createToken('auth')->plainTextToken,
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);
        $user = User::where('email', $data['email'])->first();
        if (!$user || !Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Identifiants incorrects.'], 401);
        }
        return response()->json([
            'user' => $user,
            'shop' => $user->shop,
            'token' => $user->createToken('auth')->plainTextToken,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Déconnexion réussie.']);
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => 'required|string',
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);
        $user = $request->user();
        if (!Hash::check($data['current_password'], $user->password)) {
            return response()->json(['message' => 'Le mot de passe actuel est incorrect.', 'errors' => ['current_password' => ['Le mot de passe actuel est incorrect.']]], 422);
        }
        $user->password = $data['password'];
        $user->save();
        return response()->json(['message' => 'Mot de passe modifié avec succès.']);
    }
}
