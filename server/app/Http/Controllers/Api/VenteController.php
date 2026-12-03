<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Dette;
use App\Models\Produit;
use App\Models\Vente;
use App\Models\VenteLigne;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VenteController extends Controller
{
    private function shopId(Request $request): int { return (int) $request->user()->shop_id; }

    public function store(Request $request)
    {
        $data = $request->validate([
            'client_id' => 'nullable|integer',
            'lignes' => 'required|array|min:1',
            'lignes.*.produit_id' => 'required|integer',
            'lignes.*.quantite' => 'required|integer|min:1',
            'paiement' => 'required|in:especes,credit',
            'date_vente' => 'nullable|date',
        ]);
        $shopId = $this->shopId($request);

        $client = null;
        if (!empty($data['client_id'])) {
            $client = Client::where('shop_id', $shopId)->findOrFail($data['client_id']);
        }
        if ($data['paiement'] === 'credit' && !$client) {
            return response()->json(['message' => 'Le client est obligatoire pour une vente à crédit.', 'errors' => ['client_id' => ['Le client est obligatoire pour une vente à crédit.']]], 422);
        }

        $produits = [];
        foreach ($data['lignes'] as $ligne) {
            $produit = Produit::where('shop_id', $shopId)->findOrFail($ligne['produit_id']);
            if ($produit->stock < $ligne['quantite']) {
                return response()->json(['message' => "Stock insuffisant pour le produit {$produit->nom} (disponible : {$produit->stock}).", 'errors' => ['lignes' => ["Stock insuffisant pour le produit {$produit->nom}."]]], 422);
            }
            $produits[] = [$produit, $ligne['quantite']];
        }

        $vente = DB::transaction(function () use ($data, $shopId, $client, $produits) {
            $total = 0;
            foreach ($produits as [$produit, $qte]) { $total += (float) $produit->prix_vente * $qte; }
            $vente = Vente::create([
                'shop_id' => $shopId,
                'client_id' => $client?->id,
                'total' => round($total, 2),
                'paiement' => $data['paiement'],
                'date_vente' => $data['date_vente'] ?? now()->toDateString(),
            ]);
            foreach ($produits as [$produit, $qte]) {
                $sousTotal = round((float) $produit->prix_vente * $qte, 2);
                VenteLigne::create([
                    'vente_id' => $vente->id,
                    'produit_id' => $produit->id,
                    'quantite' => $qte,
                    'prix_unitaire' => $produit->prix_vente,
                    'sous_total' => $sousTotal,
                ]);
                $produit->decrement('stock', $qte);
            }
            if ($data['paiement'] === 'credit' && $client) {
                Dette::create([
                    'shop_id' => $shopId,
                    'client_id' => $client->id,
                    'montant' => round($total, 2),
                    'motif' => 'Vente à crédit N°'.$vente->id,
                    'date_dette' => $vente->date_vente->toDateString(),
                ]);
            }
            return $vente;
        });

        $vente->load(['lignes.produit', 'client']);
        return response()->json($vente, 201);
    }

    public function index(Request $request)
    {
        $q = Vente::where('shop_id', $this->shopId($request))->with(['lignes.produit', 'client']);
        if ($request->filled('date')) { $q->whereDate('date_vente', $request->query('date')); }
        if ($request->filled('paiement')) { $q->where('paiement', $request->query('paiement')); }
        return response()->json($q->orderByDesc('date_vente')->orderByDesc('id')->get());
    }

    public function show(Request $request, int $id)
    {
        $vente = Vente::where('shop_id', $this->shopId($request))->with(['lignes.produit', 'client'])->findOrFail($id);
        $out = $vente->toArray();
        $out['dettes'] = $vente->client_id
            ? Dette::where('shop_id', $this->shopId($request))->where('client_id', $vente->client_id)
                ->where('motif', 'Vente à crédit N°'.$vente->id)->get()
            : [];
        return response()->json($out);
    }

    public function jour(Request $request)
    {
        $today = now()->toDateString();
        $ventes = Vente::where('shop_id', $this->shopId($request))->whereDate('date_vente', $today);
        return response()->json([
            'total' => (float) $ventes->sum('total'),
            'especes' => (float) (clone $ventes)->where('paiement', 'especes')->sum('total'),
            'credit' => (float) (clone $ventes)->where('paiement', 'credit')->sum('total'),
            'nombre' => $ventes->count(),
        ]);
    }
}
