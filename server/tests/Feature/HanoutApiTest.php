<?php
namespace Tests\Feature;

use App\Models\Client;
use App\Models\Dette;
use App\Models\PaiementClient;
use App\Models\Produit;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HanoutApiTest extends TestCase
{
    use RefreshDatabase;

    private function shop(array $over = []): Shop
    {
        return Shop::create(array_merge([
            'nom' => 'Hanout Test', 'proprietaire' => 'Test', 'telephone' => '0660000000',
            'adresse' => 'Rue Test', 'ville' => 'Casablanca',
        ], $over));
    }

    private function user(Shop $shop, string $role = 'admin', string $email = 'admin@test.ma'): User
    {
        return User::create(['name' => ucfirst($role), 'email' => $email, 'password' => 'password123', 'role' => $role, 'shop_id' => $shop->id]);
    }

    private function token(User $user): string
    {
        return $user->createToken('test')->plainTextToken;
    }

    private function auth(User $user): array
    {
        // En test, le guard met en cache l'utilisateur de la requête précédente ;
        // on le réinitialise pour que le token Bearer de CETTE requête soit résolu.
        // (En production chaque requête HTTP est un processus neuf : pas de souci.)
        app('auth')->forgetGuards();
        return ['Authorization' => 'Bearer '.$this->token($user), 'Accept' => 'application/json'];
    }

    // ---------- Auth ----------
    public function test_register_creates_shop_and_admin_and_token(): void
    {
        $r = $this->postJson('/api/auth/register', [
            'shop' => ['nom' => 'Hanout Ali', 'proprietaire' => 'Ali', 'telephone' => '0661111111', 'adresse' => 'Rue 1', 'ville' => 'Casablanca'],
            'user' => ['name' => 'Ali', 'email' => 'ali@test.ma', 'password' => 'password123', 'password_confirmation' => 'password123'],
        ]);
        $r->assertCreated()->assertJsonStructure(['user', 'shop', 'token']);
        $this->assertEquals('admin', $r->json('user.role'));
        $this->assertDatabaseHas('shops', ['nom' => 'Hanout Ali']);
    }

    public function test_login_ok_and_wrong_password_401(): void
    {
        $shop = $this->shop(); $user = $this->user($shop);
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password123'])
            ->assertOk()->assertJsonStructure(['user', 'token']);
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'mauvais'])
            ->assertStatus(401);
    }

    public function test_logout_and_password_change(): void
    {
        $shop = $this->shop(); $user = $this->user($shop);
        $this->putJson('/api/auth/password', ['current_password' => 'mauvais', 'password' => 'nouveau123', 'password_confirmation' => 'nouveau123'], $this->auth($user))->assertStatus(422);
        $this->putJson('/api/auth/password', ['current_password' => 'password123', 'password' => 'nouveau123', 'password_confirmation' => 'nouveau123'], $this->auth($user))->assertOk();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'nouveau123'])->assertOk();
        $this->postJson('/api/auth/logout', [], $this->auth($user))->assertOk();
    }

    public function test_bearer_token_from_login_authenticates(): void
    {
        $shop = $this->shop(); $user = $this->user($shop);
        $token = $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password123'])->assertOk()->json('token');
        $this->getJson('/api/clients', ['Authorization' => 'Bearer '.$token])->assertOk();
    }

    public function test_unauthenticated_get_is_401(): void
    {
        $this->getJson('/api/clients')->assertStatus(401);
    }

    // ---------- Rôles ----------
    public function test_lecteur_post_403_vendeur_settings_403_vendeur_equipe_403(): void
    {
        $shop = $this->shop();
        $lecteur = $this->user($shop, 'lecteur', 'lecteur@test.ma');
        $vendeur = $this->user($shop, 'vendeur', 'vendeur@test.ma');
        $this->postJson('/api/clients', ['nom' => 'X'], $this->auth($lecteur))
            ->assertStatus(403)->assertJson(['message' => 'Votre rôle ne permet pas cette action.']);
        $this->putJson('/api/settings/shop', ['nom' => 'Y'], $this->auth($vendeur))->assertStatus(403);
        $this->getJson('/api/equipe', $this->auth($vendeur))->assertStatus(403);
        $this->deleteJson('/api/clients/1', [], $this->auth($vendeur))->assertStatus(403);
        // lecteur peut lire
        $this->getJson('/api/clients', $this->auth($lecteur))->assertOk();
        $this->getJson('/api/dashboard', $this->auth($lecteur))->assertOk();
    }

    // ---------- Crédit ----------
    public function test_credit_math_and_overpay_422(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $client = Client::create(['shop_id' => $shop->id, 'nom' => 'Karim', 'telephone' => '0662222222']);
        $this->postJson("/api/clients/{$client->id}/dettes", ['montant' => 500, 'motif' => 'Courses'], $this->auth($admin))->assertCreated();
        $this->postJson("/api/clients/{$client->id}/dettes", ['montant' => 200, 'motif' => 'Sucre'], $this->auth($admin))->assertCreated();
        $this->postJson("/api/clients/{$client->id}/paiements", ['montant' => 250, 'methode' => 'especes'], $this->auth($admin))->assertCreated();
        $r = $this->getJson("/api/clients/{$client->id}", $this->auth($admin))->assertOk();
        $this->assertEquals(700, (float) $r->json('total_dettes'));
        $this->assertEquals(250, (float) $r->json('total_paiements'));
        $this->assertEquals(450, (float) $r->json('solde'));
        // surpaiement
        $this->postJson("/api/clients/{$client->id}/paiements", ['montant' => 451, 'methode' => 'especes'], $this->auth($admin))->assertStatus(422);
        // paiement exact du solde OK
        $this->postJson("/api/clients/{$client->id}/paiements", ['montant' => 450, 'methode' => 'virement'], $this->auth($admin))->assertCreated();
        $this->assertEquals(0, (float) $this->getJson("/api/clients/{$client->id}", $this->auth($admin))->json('solde'));
    }

    // ---------- Ventes ----------
    private function produit(Shop $shop, int $stock = 10, float $prix = 20): Produit
    {
        return Produit::create(['shop_id' => $shop->id, 'nom' => 'Produit '.$stock.'-'.$prix, 'categorie' => 'Épicerie', 'prix_achat' => 10, 'prix_vente' => $prix, 'stock' => $stock, 'seuil_alerte' => 5]);
    }

    public function test_cash_sale_decreases_stock(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $p = $this->produit($shop, 10, 20);
        $r = $this->postJson('/api/ventes', ['lignes' => [['produit_id' => $p->id, 'quantite' => 3]], 'paiement' => 'especes'], $this->auth($admin))->assertCreated();
        $this->assertEquals(60, (float) $r->json('total'));
        $this->assertEquals(7, $p->fresh()->stock);
        $this->assertDatabaseCount('dettes', 0);
    }

    public function test_credit_sale_creates_dette_and_decreases_stock(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $p = $this->produit($shop, 10, 20);
        $client = Client::create(['shop_id' => $shop->id, 'nom' => 'Nadia']);
        $r = $this->postJson('/api/ventes', ['client_id' => $client->id, 'lignes' => [['produit_id' => $p->id, 'quantite' => 2]], 'paiement' => 'credit'], $this->auth($admin))->assertCreated();
        $this->assertEquals(40, (float) $r->json('total'));
        $this->assertEquals(8, $p->fresh()->stock);
        $this->assertDatabaseHas('dettes', ['client_id' => $client->id, 'montant' => 40]);
        $this->assertEquals(40, (float) $this->getJson("/api/clients/{$client->id}", $this->auth($admin))->json('solde'));
    }

    public function test_credit_sale_without_client_422_and_insufficient_stock_422(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $p = $this->produit($shop, 2, 20);
        $this->postJson('/api/ventes', ['lignes' => [['produit_id' => $p->id, 'quantite' => 1]], 'paiement' => 'credit'], $this->auth($admin))->assertStatus(422);
        $this->postJson('/api/ventes', ['lignes' => [['produit_id' => $p->id, 'quantite' => 5]], 'paiement' => 'especes'], $this->auth($admin))->assertStatus(422);
        $this->assertEquals(2, $p->fresh()->stock); // stock inchangé après échec
    }

    // ---------- Relances ----------
    public function test_relances_overdue_first_and_whatsapp_link(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $recent = Client::create(['shop_id' => $shop->id, 'nom' => 'Récent', 'telephone' => '0663333333']);
        Dette::create(['shop_id' => $shop->id, 'client_id' => $recent->id, 'montant' => 100, 'motif' => 'x', 'date_dette' => now()->subDays(5)->toDateString()]);
        $vieux = Client::create(['shop_id' => $shop->id, 'nom' => 'Ancien', 'telephone' => '0664444444']);
        Dette::create(['shop_id' => $shop->id, 'client_id' => $vieux->id, 'montant' => 300, 'motif' => 'x', 'date_dette' => now()->subDays(45)->toDateString()]);
        $sansTel = Client::create(['shop_id' => $shop->id, 'nom' => 'SansTel', 'telephone' => null]);
        Dette::create(['shop_id' => $shop->id, 'client_id' => $sansTel->id, 'montant' => 50, 'motif' => 'x', 'date_dette' => now()->subDays(10)->toDateString()]);
        $paye = Client::create(['shop_id' => $shop->id, 'nom' => 'Payé', 'telephone' => '0665555555']);
        Dette::create(['shop_id' => $shop->id, 'client_id' => $paye->id, 'montant' => 100, 'motif' => 'x', 'date_dette' => now()->subDays(40)->toDateString()]);
        PaiementClient::create(['shop_id' => $shop->id, 'client_id' => $paye->id, 'montant' => 100, 'methode' => 'especes', 'date_paiement' => now()->toDateString()]);

        $r = $this->getJson('/api/relances', $this->auth($admin))->assertOk();
        $noms = collect($r->json())->pluck('client.nom')->all();
        $this->assertEquals(['Ancien', 'SansTel', 'Récent'], $noms); // plus ancienne dette d'abord, client soldé exclu
        $premier = $r->json()[0];
        $this->assertEquals(300, (float) $premier['solde']);
        $this->assertStringContainsString('Hanout Test', $premier['message_relance']);
        $this->assertStringContainsString('300', $premier['message_relance']);
        $this->assertStringStartsWith('https://wa.me/212664444444?text=', $premier['lien_whatsapp']);
        $this->assertNull($r->json()[1]['lien_whatsapp']); // sans téléphone
    }

    // ---------- Scoping multi-boutique ----------
    public function test_cross_shop_client_read_404(): void
    {
        $shopA = $this->shop(); $adminA = $this->user($shopA);
        $shopB = $this->shop(['nom' => 'Autre Hanout']); $adminB = $this->user($shopB, 'admin', 'admin2@test.ma');
        $clientB = Client::create(['shop_id' => $shopB->id, 'nom' => 'Client B']);
        $this->getJson("/api/clients/{$clientB->id}", $this->auth($adminA))->assertStatus(404);
        $this->getJson("/api/clients/{$clientB->id}", $this->auth($adminB))->assertOk();
        // la liste de A ne contient pas le client de B
        $this->assertEmpty(collect($this->getJson('/api/clients', $this->auth($adminA))->json())->where('nom', 'Client B')->all());
    }

    // ---------- Équipe : dernier admin ----------
    public function test_last_admin_protection(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $this->putJson("/api/equipe/{$admin->id}", ['role' => 'vendeur'], $this->auth($admin))->assertStatus(422);
        $this->deleteJson("/api/equipe/{$admin->id}", [], $this->auth($admin))->assertStatus(422);
        // avec un 2e admin, la rétrogradation passe
        $admin2 = $this->user($shop, 'admin', 'admin2@test.ma');
        $this->putJson("/api/equipe/{$admin->id}", ['role' => 'vendeur'], $this->auth($admin2))->assertOk();
        $this->assertEquals('vendeur', $admin->fresh()->role);
    }

    public function test_equipe_crud_admin_only(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $r = $this->postJson('/api/equipe', ['name' => 'V', 'email' => 'v@test.ma', 'password' => 'password123', 'role' => 'vendeur'], $this->auth($admin))->assertCreated();
        $this->getJson('/api/equipe', $this->auth($admin))->assertOk()->assertJsonCount(2);
        $this->deleteJson("/api/equipe/{$r->json('id')}", [], $this->auth($admin))->assertOk();
    }

    // ---------- Fournisseurs ----------
    public function test_fournisseur_solde_and_overpay(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $f = $this->postJson('/api/fournisseurs', ['nom' => 'Fourn X'], $this->auth($admin))->assertCreated()->json();
        $this->postJson("/api/fournisseurs/{$f['id']}/dettes", ['montant' => 1000, 'motif' => 'Livraison'], $this->auth($admin))->assertCreated();
        $this->postJson("/api/fournisseurs/{$f['id']}/paiements", ['montant' => 400, 'methode' => 'virement'], $this->auth($admin))->assertCreated();
        $this->assertEquals(600, (float) $this->getJson("/api/fournisseurs/{$f['id']}", $this->auth($admin))->json('solde'));
        $this->postJson("/api/fournisseurs/{$f['id']}/paiements", ['montant' => 601, 'methode' => 'especes'], $this->auth($admin))->assertStatus(422);
    }

    // ---------- Dépenses / alertes / caisse ----------
    public function test_depenses_totaux_alertes_caisse(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $this->postJson('/api/depenses', ['libelle' => 'Loyer', 'categorie' => 'loyer', 'montant' => 2000], $this->auth($admin))->assertCreated();
        $this->postJson('/api/depenses', ['libelle' => 'Élec', 'categorie' => 'electricite', 'montant' => 300], $this->auth($admin))->assertCreated();
        $t = $this->getJson('/api/depenses/totaux', $this->auth($admin))->assertOk()->json();
        $this->assertEquals(2000, (float) $t['par_categorie']['loyer']);
        $this->assertEquals(2300, (float) $t['total_mois']);
        $p = $this->produit($shop, 2, 10); // stock 2 <= seuil 5
        $this->getJson('/api/produits/alertes', $this->auth($admin))->assertOk()->assertJsonCount(1);
        $this->postJson('/api/ventes', ['lignes' => [['produit_id' => $p->id, 'quantite' => 1]], 'paiement' => 'especes'], $this->auth($admin))->assertCreated();
        $caisse = $this->getJson('/api/caisse/jour', $this->auth($admin))->assertOk()->json();
        $this->assertEquals(10, (float) $caisse['total']);
        $this->assertEquals(10, (float) $caisse['especes']);
        $this->assertEquals(1, $caisse['nombre']);
    }

    // ---------- Dashboard ----------
    public function test_dashboard_fields(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $client = Client::create(['shop_id' => $shop->id, 'nom' => 'Débiteur']);
        Dette::create(['shop_id' => $shop->id, 'client_id' => $client->id, 'montant' => 500, 'motif' => 'x', 'date_dette' => now()->toDateString()]);
        $p = $this->produit($shop, 1, 50);
        $this->postJson('/api/ventes', ['lignes' => [['produit_id' => $p->id, 'quantite' => 1]], 'paiement' => 'especes'], $this->auth($admin))->assertCreated();
        $d = $this->getJson('/api/dashboard', $this->auth($admin))->assertOk()->json();
        foreach (['credit_en_cours', 'ventes_jour', 'caisse', 'alertes_stock', 'top_debiteurs', 'mouvements_recents', 'ventes_mensuelles'] as $k) {
            $this->assertArrayHasKey($k, $d, "dashboard: clé manquante $k");
        }
        $this->assertEquals(500, (float) $d['credit_en_cours']);
        $this->assertEquals(50, (float) $d['ventes_jour']['total']);
        $this->assertEquals(50, (float) $d['caisse']);
        $this->assertEquals(1, $d['alertes_stock']['count']);
        $this->assertEquals('Débiteur', $d['top_debiteurs'][0]['nom']);
        $this->assertCount(6, $d['ventes_mensuelles']);
        $this->assertNotEmpty($d['mouvements_recents']);
    }

    public function test_settings_shop_get_put(): void
    {
        $shop = $this->shop(); $admin = $this->user($shop);
        $this->getJson('/api/settings/shop', $this->auth($admin))->assertOk()->assertJson(['nom' => 'Hanout Test']);
        $this->putJson('/api/settings/shop', ['ville' => 'Rabat'], $this->auth($admin))->assertOk()->assertJson(['ville' => 'Rabat']);
    }
}
