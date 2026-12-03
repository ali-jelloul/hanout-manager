<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Depense;
use Illuminate\Http\Request;

class DepenseController extends Controller
{
    private function shopId(Request $request): int { return (int) $request->user()->shop_id; }
    private function find(Request $request, int $id): Depense
    {
        return Depense::where('shop_id', $this->shopId($request))->findOrFail($id);
    }

    public function index(Request $request)
    {
        $q = Depense::where('shop_id', $this->shopId($request));
        if ($request->filled('categorie')) { $q->where('categorie', $request->query('categorie')); }
        if ($request->filled('mois')) { $q->whereYear('date_depense', substr($request->query('mois'), 0, 4))->whereMonth('date_depense', substr($request->query('mois'), 5, 2)); }
        return response()->json($q->orderByDesc('date_depense')->get());
    }

    public function totaux(Request $request)
    {
        $shopId = $this->shopId($request);
        $parCategorie = Depense::where('shop_id', $shopId)
            ->selectRaw('categorie, SUM(montant) as total')->groupBy('categorie')->pluck('total', 'categorie');
        $totalMois = (float) Depense::where('shop_id', $shopId)
            ->whereYear('date_depense', now()->year)->whereMonth('date_depense', now()->month)->sum('montant');
        $total = (float) Depense::where('shop_id', $shopId)->sum('montant');
        return response()->json([
            'par_categorie' => $parCategorie->map(fn ($v) => (float) $v),
            'total_mois' => $totalMois,
            'total' => $total,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'libelle' => 'required|string|max:255',
            'categorie' => 'required|in:loyer,electricite,transport,autre',
            'montant' => 'required|numeric|min:0.01',
            'date_depense' => 'nullable|date',
            'note' => 'nullable|string',
        ]);
        $d = Depense::create(array_merge($data, ['shop_id' => $this->shopId($request), 'date_depense' => $data['date_depense'] ?? now()->toDateString()]));
        return response()->json($d, 201);
    }

    public function show(Request $request, int $id) { return response()->json($this->find($request, $id)); }

    public function update(Request $request, int $id)
    {
        $d = $this->find($request, $id);
        $data = $request->validate([
            'libelle' => 'sometimes|required|string|max:255',
            'categorie' => 'sometimes|required|in:loyer,electricite,transport,autre',
            'montant' => 'sometimes|required|numeric|min:0.01',
            'date_depense' => 'nullable|date',
            'note' => 'nullable|string',
        ]);
        $d->update($data);
        return response()->json($d->fresh());
    }

    public function destroy(Request $request, int $id)
    {
        $this->find($request, $id)->delete();
        return response()->json(['message' => 'Dépense supprimée.']);
    }
}
