<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Dette;
use App\Models\PaiementClient;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    private function shopId(Request $request): int { return (int) $request->user()->shop_id; }

    private function find(Request $request, int $id): Client
    {
        return Client::where('shop_id', $this->shopId($request))->findOrFail($id);
    }

    public function index(Request $request)
    {
        $q = Client::where('shop_id', $this->shopId($request));
        if ($request->filled('search')) {
            $s = $request->query('search');
            $q->where(function ($w) use ($s) {
                $w->where('nom', 'like', "%{$s}%")->orWhere('telephone', 'like', "%{$s}%");
            });
        }
        return response()->json($q->orderBy('nom')->get()->map(fn (Client $c) => $c->toApiArray())->values());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => 'required|string|max:255',
            'telephone' => 'nullable|string|max:50',
            'adresse' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
        ]);
        $client = Client::create(array_merge($data, ['shop_id' => $this->shopId($request)]));
        return response()->json($client->toApiArray(), 201);
    }

    public function show(Request $request, int $id)
    {
        $client = $this->find($request, $id);
        $out = $client->toApiArray();
        $out['mouvements'] = $this->mouvementsList($client);
        $out['dettes'] = $client->dettes()->orderByDesc('date_dette')->get();
        $out['paiements'] = $client->paiements()->orderByDesc('date_paiement')->get();
        return response()->json($out);
    }

    public function update(Request $request, int $id)
    {
        $client = $this->find($request, $id);
        $data = $request->validate([
            'nom' => 'sometimes|required|string|max:255',
            'telephone' => 'nullable|string|max:50',
            'adresse' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
        ]);
        $client->update($data);
        return response()->json($client->fresh()->toApiArray());
    }

    public function destroy(Request $request, int $id)
    {
        $this->find($request, $id)->delete();
        return response()->json(['message' => 'Client supprimé.']);
    }

    public function addDette(Request $request, int $id)
    {
        $client = $this->find($request, $id);
        $data = $request->validate([
            'montant' => 'required|numeric|min:0.01',
            'motif' => 'nullable|string|max:255',
            'date_dette' => 'nullable|date',
        ]);
        $dette = Dette::create([
            'shop_id' => $this->shopId($request),
            'client_id' => $client->id,
            'montant' => $data['montant'],
            'motif' => $data['motif'] ?? null,
            'date_dette' => $data['date_dette'] ?? now()->toDateString(),
        ]);
        return response()->json($dette, 201);
    }

    public function addPaiement(Request $request, int $id)
    {
        $client = $this->find($request, $id);
        $data = $request->validate([
            'montant' => 'required|numeric|min:0.01',
            'methode' => 'required|in:especes,virement',
            'date_paiement' => 'nullable|date',
            'note' => 'nullable|string',
        ]);
        if ($data['montant'] > $client->solde()) {
            return response()->json(['message' => 'Le montant dépasse le solde du client.', 'errors' => ['montant' => ['Le montant dépasse le solde du client ('.$client->solde().' MAD).']]], 422);
        }
        $paiement = PaiementClient::create([
            'shop_id' => $this->shopId($request),
            'client_id' => $client->id,
            'montant' => $data['montant'],
            'methode' => $data['methode'],
            'date_paiement' => $data['date_paiement'] ?? now()->toDateString(),
            'note' => $data['note'] ?? null,
        ]);
        return response()->json($paiement, 201);
    }

    public function mouvements(Request $request, int $id)
    {
        $client = $this->find($request, $id);
        $out = $client->toApiArray();
        $out['mouvements'] = $this->mouvementsList($client);
        return response()->json($out);
    }

    private function mouvementsList(Client $client): array
    {
        $dettes = $client->dettes()->orderByDesc('date_dette')->get()->map(fn ($d) => [
            'type' => 'dette', 'id' => $d->id, 'montant' => (float) $d->montant,
            'motif' => $d->motif, 'date' => $d->date_dette->toDateString(), 'created_at' => $d->created_at,
        ]);
        $paiements = $client->paiements()->orderByDesc('date_paiement')->get()->map(fn ($p) => [
            'type' => 'paiement', 'id' => $p->id, 'montant' => (float) $p->montant,
            'methode' => $p->methode, 'note' => $p->note, 'date' => $p->date_paiement->toDateString(), 'created_at' => $p->created_at,
        ]);
        return $dettes->concat($paiements)->sortByDesc('date')->values()->all();
    }
}
