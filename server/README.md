# Hanout Manager — Backend API (Laravel)

API Laravel 13 (PHP 8.3) + MariaDB + Sanctum pour la gestion des hanouts
(épiceries de quartier marocaines) : clients à crédit, produits et stock,
ventes, fournisseurs, dépenses, relances WhatsApp et tableau de bord.

> Montants en MAD (`decimal(12,2)`), textes d'interface en français.
> Multi-boutique : chaque enregistrement appartient à une boutique (`shop_id`) ;
> toute requête est filtrée sur la boutique de l'utilisateur connecté ;
> l'accès à une ressource d'une autre boutique retourne **404**.

## Prérequis

- PHP 8.3, Composer, MariaDB en cours d'exécution
- Bases `hanout` et `hanout_test` + utilisateur MySQL `hanout` avec tous les
  privilèges sur ces deux bases

## Installation

```bash
cd server
composer install
cp .env.example .env
# Éditer .env : DB_CONNECTION=mysql, DB_HOST=127.0.0.1, DB_PORT=3306,
# DB_DATABASE=hanout, DB_USERNAME=hanout, DB_PASSWORD=<mot de passe MySQL>
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Le mot de passe DB ne doit **jamais** être commité : `.env` est dans
`.gitignore` et `phpunit.xml` ne contient qu'une valeur vide pour
`DB_PASSWORD` (voir « Tests »).

## Comptes démo (après `migrate:fresh --seed`)

Boutique **« Hanout Démo »** (Casablanca) — mot de passe : `password`

| Rôle | Email |
|---|---|
| admin | demo@hanout.ma |
| vendeur | vendeur@hanout.ma |
| lecteur | lecteur@hanout.ma |

Données démo : 6 clients (un gros solde, une dette en retard de plus de
30 jours, un client soldé, un client sans crédit), 8 produits (2 en alerte
de stock), 5 ventes (espèces/crédit, dont 3 aujourd'hui), 2 fournisseurs
(un avec un solde restant), 5 dépenses (loyer, électricité, transport, autre).

## Authentification

Bearer token Sanctum : `Authorization: Bearer <token>` sur toutes les routes
sauf `POST /api/auth/register` et `POST /api/auth/login`.

## Rôles

Middleware `EnsureRole` — toute action interdite retourne
`403 {"message": "Votre rôle ne permet pas cette action."}`.

| Rôle | Droits |
|---|---|
| **admin** | Tout : écriture, suppressions, paramètres, équipe |
| **vendeur** | Travail quotidien (clients, dettes, paiements, produits, ventes, fournisseurs, dépenses — création/modification), pas de suppressions, pas de paramètres, pas d'équipe |
| **lecteur** | Lecture seule (GET) ; tout POST/PUT/DELETE → 403 |

Protection du dernier admin : rétrograder ou supprimer le dernier
administrateur de la boutique → **422**.

## Règles métier

- **Solde client** = dettes − paiements. Un paiement supérieur au solde → **422**.
- **Vente** : total calculé côté serveur (`prix_vente × quantité`), stock vérifié
  ligne par ligne (insuffisant → **422**, sans modifier le stock) puis décrémenté.
  Vente à crédit ⇒ `client_id` obligatoire et création automatique d'une
  `Dette` de montant = total. Vente espèces ⇒ aucune dette.
- **Solde fournisseur** = dettes − paiements ; surpaiement → **422**.
- **Dette en retard** : `date_dette` de plus de 30 jours et solde client > 0.
- **Alerte stock** : `stock <= seuil_alerte` (défaut 5).
- **Relances** : clients avec solde > 0, triés par plus ancienne dette d'abord ;
  chaque entrée inclut `solde`, `plus_dette` (date de la plus ancienne dette),
  `message_relance` (texte poli en français nommant la boutique et le montant)
  et `lien_whatsapp` (`https://wa.me/<chiffres>?text=<message encodé>`,
  `0` initial converti en `212`, `null` sans téléphone).

## Tests

```bash
# Le mot de passe DB est lu depuis l'environnement, jamais écrit dans phpunit.xml
DB_PASSWORD="$(cat /tmp/hanout-db-pass.txt)" php artisan test
```

18 tests feature (101 assertions) sur la base `hanout_test` :
auth (register/login/logout/mot de passe erroné), rôles (lecteur POST → 403,
vendeur paramètres/équipe → 403), calcul du crédit et surpaiement → 422,
ventes (espèces décrémente le stock, crédit crée une dette, stock
insuffisant → 422), relances (client en retard d'abord, lien WhatsApp),
isolation multi-boutique (client d'une autre boutique → 404), protection du
dernier admin, fournisseurs, dépenses/totaux/alertes/caisse, dashboard,
paramètres.

## API — toutes les routes sous `/api`, JSON

### Auth

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Crée boutique + admin en un appel → 201 `{user, shop, token}` |
| POST | `/auth/login` | public | → 200 `{user, token}` ; mot de passe erroné → 401 |
| POST | `/auth/logout` | auth | → 200 |
| PUT | `/auth/password` | auth | `{current_password, password, password_confirmation}` ; actuel erroné → 422 |

### Clients & crédit

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/clients?search=` | tous | Chaque client avec `total_dettes`, `total_paiements`, `solde` |
| POST | `/clients` | admin+vendeur | |
| GET | `/clients/{id}` | tous | + historique `mouvements`, `dettes`, `paiements`, `solde` |
| PUT | `/clients/{id}` | admin+vendeur | |
| DELETE | `/clients/{id}` | admin | |
| POST | `/clients/{id}/dettes` | admin+vendeur | `{montant, motif, date_dette?}` → 201 |
| POST | `/clients/{id}/paiements` | admin+vendeur | `{montant, methode: especes\|virement, date_paiement?, note?}` ; surpaiement → 422 |
| GET | `/clients/{id}/mouvements` | tous | Dettes + paiements combinés, triés par date desc |
| GET | `/relances` | tous | Soldes > 0, plus ancienne dette d'abord, `message_relance` + `lien_whatsapp` |

### Produits & ventes

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/produits?search=&categorie=` | tous | |
| POST | `/produits` | admin+vendeur | |
| GET | `/produits/{id}` | tous | |
| PUT | `/produits/{id}` | admin+vendeur | |
| DELETE | `/produits/{id}` | admin | |
| GET | `/produits/alertes` | tous | `stock <= seuil_alerte` |
| POST | `/ventes` | admin+vendeur | `{client_id?, lignes: [{produit_id, quantite}], paiement: especes\|credit, date_vente?}` → 201 `{vente, lignes, total}` |
| GET | `/ventes?date=&paiement=` | tous | |
| GET | `/ventes/{id}` | tous | + lignes, client, dettes créées |
| GET | `/caisse/jour` | tous | `{total, especes, credit, nombre}` du jour |

### Fournisseurs & dépenses

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET/POST/PUT/DELETE | `/fournisseurs`, `/fournisseurs/{id}` | GET tous ; écriture admin+vendeur ; DELETE admin | `GET /{id}` inclut `solde` |
| POST | `/fournisseurs/{id}/dettes` | admin+vendeur | `{montant, motif, date_dette?}` |
| POST | `/fournisseurs/{id}/paiements` | admin+vendeur | `{montant, methode, date_paiement?}` ; surpaiement → 422 |
| GET/POST/PUT/DELETE | `/depenses`, `/depenses/{id}` | GET tous ; écriture admin+vendeur ; DELETE admin | `categorie: loyer\|electricite\|transport\|autre` |
| GET | `/depenses/totaux` | tous | Totaux par catégorie + `total_mois` + `total` |

### Dashboard, paramètres, équipe

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/dashboard` | tous | `credit_en_cours`, `ventes_jour`, `caisse` (espèces du jour), `alertes_stock` `{count, list}`, `top_debiteurs` (5), `mouvements_recents` (dettes+paiements+ventes), `ventes_mensuelles` (6 derniers mois, labels français) |
| GET | `/settings/shop` | tous | Profil de la boutique |
| PUT | `/settings/shop` | admin | |
| GET | `/equipe` | admin | |
| POST | `/equipe` | admin | `{name, email, password, role: admin\|vendeur\|lecteur}` |
| PUT | `/equipe/{id}` | admin | Changement de rôle (dernier admin protégé) |
| DELETE | `/equipe/{id}` | admin | (dernier admin protégé, pas d'auto-suppression) |

## Structure

```
app/Http/Controllers/Api/   Auth, Client, Relance, Produit, Vente,
                            Fournisseur, Depense, Dashboard, Settings, Equipe
app/Http/Middleware/EnsureRole.php
app/Models/                 Shop, User, Client, Dette, PaiementClient,
                            Produit, Vente, VenteLigne, Fournisseur,
                            DetteFournisseur, PaiementFournisseur, Depense
database/migrations/        shops (+role/shop_id sur users), clients+dettes+
                            paiements, produits+ventes+lignes,
                            fournisseurs+dettes/paiements+depenses
database/seeders/DatabaseSeeder.php
routes/api.php
tests/Feature/HanoutApiTest.php
```
