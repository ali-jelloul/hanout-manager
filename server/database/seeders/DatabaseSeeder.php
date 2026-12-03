<?php
namespace Database\Seeders;

use App\Models\Client;
use App\Models\Depense;
use App\Models\Dette;
use App\Models\DetteFournisseur;
use App\Models\Fournisseur;
use App\Models\PaiementClient;
use App\Models\PaiementFournisseur;
use App\Models\Produit;
use App\Models\Shop;
use App\Models\User;
use App\Models\Vente;
use App\Models\VenteLigne;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $shop = Shop::create([
            'nom' => 'Hanout Démo',
            'proprietaire' => 'Mohamed Démo',
            'telephone' => '0661234567',
            'adresse' => '12 Rue des Épices',
            'ville' => 'Casablanca',
        ]);
        User::create([
            'name' => 'Admin Démo', 'email' => 'demo@hanout.ma', 'password' => 'password',
            'role' => 'admin', 'shop_id' => $shop->id,
        ]);
        User::create([
            'name' => 'Vendeur Démo', 'email' => 'vendeur@hanout.ma', 'password' => 'password',
            'role' => 'vendeur', 'shop_id' => $shop->id,
        ]);
        User::create([
            'name' => 'Lecteur Démo', 'email' => 'lecteur@hanout.ma', 'password' => 'password',
            'role' => 'lecteur', 'shop_id' => $shop->id,
        ]);

        $today = Carbon::today();
        $clients = [];
        $clients['grand'] = Client::create(['shop_id' => $shop->id, 'nom' => 'Hassan El Fassi', 'telephone' => '0661112233', 'adresse' => 'Hay Maârif']);
        $clients['retard'] = Client::create(['shop_id' => $shop->id, 'nom' => 'Fatima Zahra', 'telephone' => '0677445566', 'adresse' => 'Derb Sultan']);
        $clients['paye'] = Client::create(['shop_id' => $shop->id, 'nom' => 'Youssef Amrani', 'telephone' => '0655889900', 'adresse' => 'Aïn Sebaâ']);
        $clients['sans'] = Client::create(['shop_id' => $shop->id, 'nom' => 'Khadija Bennis', 'telephone' => '0699001122', 'adresse' => 'Bourgogne']);
        $clients['moyen'] = Client::create(['shop_id' => $shop->id, 'nom' => 'Omar Tazi', 'telephone' => null, 'adresse' => 'Sidi Maârouf']);
        $clients['petit'] = Client::create(['shop_id' => $shop->id, 'nom' => 'Salma Idrissi', 'telephone' => '0612345678', 'adresse' => 'Anfa']);

        // Grand solde : 1500 MAD de dettes, 300 payés => solde 1200
        Dette::create(['shop_id' => $shop->id, 'client_id' => $clients['grand']->id, 'montant' => 900, 'motif' => 'Courses du mois', 'date_dette' => $today->copy()->subDays(10)]);
        Dette::create(['shop_id' => $shop->id, 'client_id' => $clients['grand']->id, 'montant' => 600, 'motif' => 'Huile et sucre', 'date_dette' => $today->copy()->subDays(3)]);
        PaiementClient::create(['shop_id' => $shop->id, 'client_id' => $clients['grand']->id, 'montant' => 300, 'methode' => 'especes', 'date_paiement' => $today->copy()->subDays(2)]);
        // En retard : dette de 45 jours, solde > 0
        Dette::create(['shop_id' => $shop->id, 'client_id' => $clients['retard']->id, 'montant' => 450, 'motif' => 'Courses', 'date_dette' => $today->copy()->subDays(45)]);
        // Entièrement payé : dette 200, paiement 200 => solde 0
        Dette::create(['shop_id' => $shop->id, 'client_id' => $clients['paye']->id, 'montant' => 200, 'motif' => 'Courses', 'date_dette' => $today->copy()->subDays(20)]);
        PaiementClient::create(['shop_id' => $shop->id, 'client_id' => $clients['paye']->id, 'montant' => 200, 'methode' => 'virement', 'date_paiement' => $today->copy()->subDays(5)]);
        // Moyen : dette 180, sans téléphone (pour tester lien WhatsApp null)
        Dette::create(['shop_id' => $shop->id, 'client_id' => $clients['moyen']->id, 'montant' => 180, 'motif' => 'Pain et lait', 'date_dette' => $today->copy()->subDays(6)]);
        // Petit : dette 75
        Dette::create(['shop_id' => $shop->id, 'client_id' => $clients['petit']->id, 'montant' => 75, 'motif' => 'Thé et café', 'date_dette' => $today->copy()->subDays(1)]);
        // 'sans' : aucun crédit

        $produits = [];
        $produits['huile'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Huile de table 5L', 'categorie' => 'Épicerie', 'prix_achat' => 85, 'prix_vente' => 98, 'stock' => 24, 'seuil_alerte' => 5]);
        $produits['sucre'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Sucre 2kg', 'categorie' => 'Épicerie', 'prix_achat' => 16, 'prix_vente' => 19, 'stock' => 40, 'seuil_alerte' => 5]);
        $produits['the'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Thé vert 200g', 'categorie' => 'Épicerie', 'prix_achat' => 12, 'prix_vente' => 15, 'stock' => 3, 'seuil_alerte' => 5]); // alerte
        $produits['lait'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Lait UHT 1L', 'categorie' => 'Frais', 'prix_achat' => 7, 'prix_vente' => 8.5, 'stock' => 30, 'seuil_alerte' => 10]);
        $produits['pain'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Pain complet', 'categorie' => 'Boulangerie', 'prix_achat' => 2, 'prix_vente' => 3, 'stock' => 2, 'seuil_alerte' => 5]); // alerte
        $produits['cafe'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Café moulu 250g', 'categorie' => 'Épicerie', 'prix_achat' => 22, 'prix_vente' => 28, 'stock' => 15, 'seuil_alerte' => 5]);
        $produits['eau'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Eau minérale 1,5L', 'categorie' => 'Boissons', 'prix_achat' => 4, 'prix_vente' => 6, 'stock' => 60, 'seuil_alerte' => 10]);
        $produits['savon'] = Produit::create(['shop_id' => $shop->id, 'nom' => 'Savon liquide 1L', 'categorie' => 'Hygiène', 'prix_achat' => 14, 'prix_vente' => 18, 'stock' => 12, 'seuil_alerte' => 5]);

        $mkVente = function (array $lignes, string $paiement, ?int $clientId, Carbon $date) use ($shop) {
            $total = 0;
            foreach ($lignes as [$p, $q]) { $total += (float) $p->prix_vente * $q; }
            $vente = Vente::create(['shop_id' => $shop->id, 'client_id' => $clientId, 'total' => $total, 'paiement' => $paiement, 'date_vente' => $date->toDateString()]);
            foreach ($lignes as [$p, $q]) {
                VenteLigne::create(['vente_id' => $vente->id, 'produit_id' => $p->id, 'quantite' => $q, 'prix_unitaire' => $p->prix_vente, 'sous_total' => (float) $p->prix_vente * $q]);
                $p->decrement('stock', $q);
            }
            if ($paiement === 'credit' && $clientId) {
                Dette::create(['shop_id' => $shop->id, 'client_id' => $clientId, 'montant' => $total, 'motif' => 'Vente à crédit N°'.$vente->id, 'date_dette' => $date->toDateString()]);
            }
            return $vente;
        };
        // 5 ventes : 3 aujourd'hui (2 espèces, 1 crédit), 2 plus anciennes
        $mkVente([[$produits['huile'], 1], [$produits['sucre'], 2]], 'especes', null, $today);
        $mkVente([[$produits['lait'], 4], [$produits['pain'], 2]], 'especes', null, $today);
        $mkVente([[$produits['cafe'], 1], [$produits['the'], 2]], 'credit', $clients['petit']->id, $today);
        $mkVente([[$produits['eau'], 6]], 'especes', null, $today->copy()->subDays(2));
        $mkVente([[$produits['savon'], 1]], 'credit', $clients['moyen']->id, $today->copy()->subDays(4));

        $f1 = Fournisseur::create(['shop_id' => $shop->id, 'nom' => 'Distributeur Atlas', 'telephone' => '0522001122', 'adresse' => 'Zone Industrielle, Casablanca']);
        $f2 = Fournisseur::create(['shop_id' => $shop->id, 'nom' => 'Épicerie Centrale', 'telephone' => '0522334455', 'adresse' => 'Derb Omar']);
        DetteFournisseur::create(['shop_id' => $shop->id, 'fournisseur_id' => $f1->id, 'montant' => 2500, 'motif' => 'Livraison huile et sucre', 'date_dette' => $today->copy()->subDays(12)]);
        PaiementFournisseur::create(['shop_id' => $shop->id, 'fournisseur_id' => $f1->id, 'montant' => 1000, 'methode' => 'virement', 'date_paiement' => $today->copy()->subDays(4)]);
        DetteFournisseur::create(['shop_id' => $shop->id, 'fournisseur_id' => $f2->id, 'montant' => 800, 'motif' => 'Livraison thé et café', 'date_dette' => $today->copy()->subDays(8)]);
        PaiementFournisseur::create(['shop_id' => $shop->id, 'fournisseur_id' => $f2->id, 'montant' => 800, 'methode' => 'especes', 'date_paiement' => $today->copy()->subDays(1)]);

        Depense::create(['shop_id' => $shop->id, 'libelle' => 'Loyer du mois', 'categorie' => 'loyer', 'montant' => 2500, 'date_depense' => $today->copy()->startOfMonth()]);
        Depense::create(['shop_id' => $shop->id, 'libelle' => 'Facture électricité', 'categorie' => 'electricite', 'montant' => 320, 'date_depense' => $today->copy()->subDays(6)]);
        Depense::create(['shop_id' => $shop->id, 'libelle' => 'Transport marchandises', 'categorie' => 'transport', 'montant' => 150, 'date_depense' => $today->copy()->subDays(3)]);
        Depense::create(['shop_id' => $shop->id, 'libelle' => 'Sacs plastiques', 'categorie' => 'autre', 'montant' => 80, 'date_depense' => $today->copy()->subDays(2)]);
        Depense::create(['shop_id' => $shop->id, 'libelle' => 'Réparation balance', 'categorie' => 'autre', 'montant' => 120, 'date_depense' => $today->copy()->subDays(1)]);
    }
}
