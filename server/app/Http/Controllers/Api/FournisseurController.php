<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DetteFournisseur;
use App\Models\Fournisseur;
use App\Models\PaiementFournisseur;
use Illuminate\Http\Request;

class FournisseurController extends Controller
{
    private function shopId(Request $request): int { return (int) $request->user()->shop_id; }
    private function find(Request $request, int $id): Fournisseur
    {
        return Fournisseur::where('shop_id', $this->shopId($request))->findOrFail($id);
    }

    public function index(Request $request)
    {
        return response()->json(Fournisseur::where('shop_id', $this->shopId($request))->orderBy('nom')->get()->map(fn (Fournisseur $f) => $f->toApiArray())->values());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => 'required|string|max:255',
            'telephone' => 'nullable|string|max:50',
            'adresse' => 'nullable|string|max:255',
        ]);
        $f = Fournisseur::create(array_merge($data, ['shop_id' => $this->shopId($request)]));
        return response()->json($f->toApiArray(), 201);
    }

    public function show(Request $request, int $id)
    {
        $f = $this->find($request, $id);
        $out = $f->toApiArray();
        $out['dettes'] = $f->dettes()->orderByDesc('date_dette')->get();
        $out['paiements'] = $f->paiements()->orderByDesc('date_paiement')->get();
        return response()->json($out);
    }

    public function update(Request $request, int $id)
    {
        $f = $this->find($request, $id);
        $data = $request->validate([
            'nom' => 'sometimes|required|string|max:255',
            'telephone' => 'nullable|string|max:50',
            'adresse' => 'nullable|string|max:255',
        ]);
        $f->update($data);
        return response()->json($f->fresh()->toApiArray());
    }

    public function destroy(Request $request, int $id)
    {
        $this->find($request, $id)->delete();
        return response()->json(['message' => 'Fournisseur supprimé.']);
    }

    public function addDette(Request $request, int $id)
    {
        $f = $this->find($request, $id);
        $data = $request->validate([
            'montant' => 'required|numeric|min:0.01',
            'motif' => 'nullable|string|max:255',
            'date_dette' => 'nullable|date',
        ]);
        $d = DetteFournisseur::create([
            'shop_id' => $this->shopId($request), 'fournisseur_id' => $f->id,
            'montant' => $data['montant'], 'motif' => $data['motif'] ?? null,
            'date_dette' => $data['date_dette'] ?? now()->toDateString(),
        ]);
        return response()->json($d, 201);
    }

    public function addPaiement(Request $request, int $id)
    {
        $f = $this->find($request, $id);
        $data = $request->validate([
            'montant' => 'required|numeric|min:0.01',
            'methode' => 'required|in:especes,virement',
            'date_paiement' => 'nullable|date',
        ]);
        if ($data['montant'] > $f->solde()) {
            return response()->json(['message' => 'Le montant dépasse le solde du fournisseur.', 'errors' => ['montant' => ['Le montant dépasse le solde du fournisseur ('.$f->solde().' MAD).']]], 422);
        }
        $p = PaiementFournisseur::create([
            'shop_id' => $this->shopId($request), 'fournisseur_id' => $f->id,
            'montant' => $data['montant'], 'methode' => $data['methode'],
            'date_paiement' => $data['date_paiement'] ?? now()->toDateString(),
        ]);
        return response()->json($p, 201);
    }
}
