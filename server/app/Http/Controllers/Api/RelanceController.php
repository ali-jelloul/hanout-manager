<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;

class RelanceController extends Controller
{
    public function index(Request $request)
    {
        $shopId = (int) $request->user()->shop_id;
        $shopNom = $request->user()->shop->nom ?? 'votre hanout';
        $clients = Client::where('shop_id', $shopId)->orderBy('nom')->get()
            ->map(function (Client $c) {
                $solde = $c->solde();
                $plusAncienne = $c->dettes()->orderBy('date_dette')->first();
                return [
                    'client' => $c->toApiArray(),
                    'solde' => $solde,
                    'plus_dette' => $plusAncienne ? $plusAncienne->date_dette->toDateString() : null,
                ];
            })
            ->filter(fn ($r) => $r['solde'] > 0)
            ->sortBy(fn ($r) => $r['plus_dette'] ?? '9999-12-31')
            ->values()
            ->map(function ($r) use ($shopNom) {
                $nom = $r['client']['nom'];
                $montant = number_format($r['solde'], 2, ',', ' ');
                $message = "Bonjour {$nom}, ceci est un rappel amical de {$shopNom} : il vous reste un solde de {$montant} MAD à régler. Merci de passer au magasin pour régulariser votre situation. Merci beaucoup !";
                $r['message_relance'] = $message;
                $tel = $r['client']['telephone'] ?? null;
                if ($tel) {
                    $digits = preg_replace('/\D/', '', $tel);
                    if (str_starts_with($digits, '0')) { $digits = '212'.substr($digits, 1); }
                    $r['lien_whatsapp'] = $digits !== '' ? 'https://wa.me/'.$digits.'?text='.urlencode($message) : null;
                } else {
                    $r['lien_whatsapp'] = null;
                }
                return $r;
            });
        return response()->json($clients);
    }
}
