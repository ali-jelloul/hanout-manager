<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Dette;
use App\Models\PaiementClient;
use App\Models\Produit;
use App\Models\Vente;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $shopId = (int) $request->user()->shop_id;
        $today = now()->toDateString();

        $clients = Client::where('shop_id', $shopId)->get();
        $creditEnCours = round($clients->sum(fn (Client $c) => max(0, $c->solde())), 2);

        $ventesJourQ = Vente::where('shop_id', $shopId)->whereDate('date_vente', $today);
        $ventesJour = [
            'total' => (float) $ventesJourQ->sum('total'),
            'especes' => (float) (clone $ventesJourQ)->where('paiement', 'especes')->sum('total'),
            'credit' => (float) (clone $ventesJourQ)->where('paiement', 'credit')->sum('total'),
            'nombre' => $ventesJourQ->count(),
        ];

        $alertes = Produit::where('shop_id', $shopId)->whereColumn('stock', '<=', 'seuil_alerte')->orderBy('stock')->get();

        $topDebiteurs = $clients->map(fn (Client $c) => array_merge($c->toApiArray(), ['solde' => $c->solde()]))
            ->filter(fn ($c) => $c['solde'] > 0)->sortByDesc('solde')->take(5)->values();

        $dettes = Dette::where('shop_id', $shopId)->with('client')->latest()->take(5)->get()->map(fn ($d) => [
            'type' => 'dette', 'id' => $d->id, 'montant' => (float) $d->montant, 'motif' => $d->motif,
            'client' => $d->client?->nom, 'date' => $d->date_dette->toDateString(), 'created_at' => $d->created_at,
        ]);
        $paiements = PaiementClient::where('shop_id', $shopId)->with('client')->latest()->take(5)->get()->map(fn ($p) => [
            'type' => 'paiement', 'id' => $p->id, 'montant' => (float) $p->montant, 'methode' => $p->methode,
            'client' => $p->client?->nom, 'date' => $p->date_paiement->toDateString(), 'created_at' => $p->created_at,
        ]);
        $ventes = Vente::where('shop_id', $shopId)->with('client')->latest()->take(5)->get()->map(fn ($v) => [
            'type' => 'vente', 'id' => $v->id, 'montant' => (float) $v->total, 'paiement' => $v->paiement,
            'client' => $v->client?->nom, 'date' => $v->date_vente->toDateString(), 'created_at' => $v->created_at,
        ]);
        $mouvements = $dettes->concat($paiements)->concat($ventes)
            ->sortByDesc('created_at')->take(10)->values();

        $moisFr = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
        $ventesMensuelles = [];
        for ($i = 5; $i >= 0; $i--) {
            $d = Carbon::now()->subMonths($i);
            $total = (float) Vente::where('shop_id', $shopId)
                ->whereYear('date_vente', $d->year)->whereMonth('date_vente', $d->month)->sum('total');
            $ventesMensuelles[] = ['mois' => $moisFr[$d->month - 1].' '.$d->year, 'total' => $total];
        }

        return response()->json([
            'credit_en_cours' => $creditEnCours,
            'ventes_jour' => $ventesJour,
            'caisse' => $ventesJour['especes'],
            'alertes_stock' => ['count' => $alertes->count(), 'list' => $alertes],
            'top_debiteurs' => $topDebiteurs,
            'mouvements_recents' => $mouvements,
            'ventes_mensuelles' => $ventesMensuelles,
        ]);
    }
}
