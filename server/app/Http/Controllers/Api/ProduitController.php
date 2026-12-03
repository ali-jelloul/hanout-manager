<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Produit;
use Illuminate\Http\Request;

class ProduitController extends Controller
{
    private function shopId(Request $request): int { return (int) $request->user()->shop_id; }
    private function find(Request $request, int $id): Produit
    {
        return Produit::where('shop_id', $this->shopId($request))->findOrFail($id);
    }

    public function index(Request $request)
    {
        $q = Produit::where('shop_id', $this->shopId($request));
        if ($request->filled('search')) {
            $s = $request->query('search');
            $q->where(function ($w) use ($s) {
                $w->where('nom', 'like', "%{$s}%")->orWhere('code_barres', 'like', "%{$s}%");
            });
        }
        if ($request->filled('categorie')) { $q->where('categorie', $request->query('categorie')); }
        return response()->json($q->orderBy('nom')->get());
    }

    public function alertes(Request $request)
    {
        $list = Produit::where('shop_id', $this->shopId($request))
            ->whereColumn('stock', '<=', 'seuil_alerte')->orderBy('stock')->get();
        return response()->json($list);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => 'required|string|max:255',
            'categorie' => 'nullable|string|max:255',
            'prix_achat' => 'nullable|numeric|min:0',
            'prix_vente' => 'required|numeric|min:0',
            'stock' => 'nullable|integer|min:0',
            'seuil_alerte' => 'nullable|integer|min:0',
            'code_barres' => 'nullable|string|max:255',
        ]);
        $produit = Produit::create(array_merge($data, ['shop_id' => $this->shopId($request)]));
        return response()->json($produit, 201);
    }

    public function show(Request $request, int $id) { return response()->json($this->find($request, $id)); }

    public function update(Request $request, int $id)
    {
        $produit = $this->find($request, $id);
        $data = $request->validate([
            'nom' => 'sometimes|required|string|max:255',
            'categorie' => 'nullable|string|max:255',
            'prix_achat' => 'nullable|numeric|min:0',
            'prix_vente' => 'sometimes|required|numeric|min:0',
            'stock' => 'nullable|integer|min:0',
            'seuil_alerte' => 'nullable|integer|min:0',
            'code_barres' => 'nullable|string|max:255',
        ]);
        $produit->update($data);
        return response()->json($produit->fresh());
    }

    public function destroy(Request $request, int $id)
    {
        $this->find($request, $id)->delete();
        return response()->json(['message' => 'Produit supprimé.']);
    }
}
