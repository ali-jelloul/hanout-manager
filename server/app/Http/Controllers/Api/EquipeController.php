<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;

class EquipeController extends Controller
{
    private function shopId(Request $request): int { return (int) $request->user()->shop_id; }

    public function index(Request $request)
    {
        return response()->json(User::where('shop_id', $this->shopId($request))->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => ['required', Password::min(8)],
            'role' => 'required|in:admin,vendeur,lecteur',
        ]);
        $user = User::create(array_merge($data, ['shop_id' => $this->shopId($request)]));
        return response()->json($user, 201);
    }

    public function update(Request $request, int $id)
    {
        $user = User::where('shop_id', $this->shopId($request))->findOrFail($id);
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|string|email|max:255|unique:users,email,'.$user->id,
            'password' => ['sometimes', Password::min(8)],
            'role' => 'sometimes|required|in:admin,vendeur,lecteur',
        ]);
        if (isset($data['role']) && $data['role'] !== 'admin' && $user->role === 'admin') {
            $admins = User::where('shop_id', $this->shopId($request))->where('role', 'admin')->count();
            if ($admins <= 1) {
                return response()->json(['message' => 'Impossible de rétrograder le dernier administrateur.', 'errors' => ['role' => ['Impossible de rétrograder le dernier administrateur.']]], 422);
            }
        }
        $user->update($data);
        return response()->json($user->fresh());
    }

    public function destroy(Request $request, int $id)
    {
        $user = User::where('shop_id', $this->shopId($request))->findOrFail($id);
        if ($user->role === 'admin') {
            $admins = User::where('shop_id', $this->shopId($request))->where('role', 'admin')->count();
            if ($admins <= 1) {
                return response()->json(['message' => 'Impossible de supprimer le dernier administrateur.', 'errors' => ['role' => ['Impossible de supprimer le dernier administrateur.']]], 422);
            }
        }
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Vous ne pouvez pas supprimer votre propre compte.', 'errors' => ['role' => ['Vous ne pouvez pas supprimer votre propre compte.']]], 422);
        }
        $user->delete();
        return response()->json(['message' => 'Membre supprimé.']);
    }
}
