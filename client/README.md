# Hanout Manager — Frontend

Interface web (React 19 + Vite) du SaaS **Hanout Manager** pour les épiceries de
quartier marocaines (hanouts) : crédit clients, relances WhatsApp, stock, ventes,
fournisseurs, dépenses, tableau de bord et gestion d'équipe.

## Prérequis

- Node.js 20+ et npm
- Le backend Laravel en cours d'exécution sur `http://127.0.0.1:8000`
  (dossier `../server/`)

## Installation

```bash
npm install
```

## Développement

```bash
npm run dev
```

L'application est servie sur `http://localhost:5173` (port Vite par défaut).
En développement, les appels `/api` sont proxifiés vers
`http://127.0.0.1:8000` (voir `server.proxy` dans `vite.config.js`), donc
aucune configuration CORS n'est nécessaire côté backend en local.

## Production

```bash
npm run build   # génère dist/
npm run preview # sert le build localement
```

## Authentification

- Le token JWT est stocké dans `localStorage` sous la clé `hanout_token`
  (utilisateur sous `hanout_user`, boutique sous `hanout_shop`).
- Rôles : **admin** (tout), **vendeur** (travail quotidien, pas de
  Paramètres/Équipe ni de suppressions), **lecteur** (lecture seule : aucun
  bouton ni formulaire de création/modification/suppression, badge
  « Lecture seule »).
- Le badge de rôle est visible dans la barre latérale et la barre supérieure.

## Pages

| Route | Page |
| --- | --- |
| `/connexion` | Connexion |
| `/inscription` | Création boutique + compte admin |
| `/` | Tableau de bord (statistiques, top 5 débiteurs, mouvements récents, ventes 6 mois, alertes stock) |
| `/clients` | Clients (recherche, solde) |
| `/clients/:id` | Détail client : historique dettes/paiements, ajout dette, enregistrement paiement (reste à payer en direct) |
| `/relances` | Relances par dette la plus ancienne, badge « En retard (+30 jours) », message + bouton WhatsApp |
| `/produits` | Produits (CRUD, recherche, filtre catégorie, alertes stock) |
| `/ventes` | Nouvelle vente (lignes × quantités, total en direct, espèces/crédit, client obligatoire en crédit), historique filtré, caisse du jour |
| `/fournisseurs` | Fournisseurs (CRUD, solde, dettes/paiements) |
| `/depenses` | Dépenses (CRUD, filtre catégorie, totaux par catégorie + total du mois) |
| `/parametres` | Profil boutique (admin), changement de mot de passe |
| `/equipe` | Équipe (admin) : ajout de membre avec rôle, changement de rôle, suppression — avec protection du dernier administrateur |

## Interface

- Barre latérale à gauche sur ordinateur (icônes + libellés), barre d'onglets
  en haut sur téléphone.
- Interface en français, montants formatés en MAD (`1 250,00 MAD`).
- CSS simple, sans framework UI.

## Tests

```bash
npm test
```

Vitest + Testing Library (jsdom). Les tests couvrent :

- `src/lib/utils.test.js` — calcul du solde (dettes − paiements), reste à payer
  après paiement partiel, totaux de vente (lignes × quantités), détection de
  retard (> 30 jours), formatage MAD.
- `src/lib/api.test.js` — token Bearer, login, erreurs 401/403 (message de
  rôle), création de vente, recherche clients.
- `src/pages/DashboardPage.test.jsx` — rendu des statistiques, top débiteurs,
  alertes stock.
- `src/pages/RelancesPage.test.jsx` — badge « En retard », bouton WhatsApp
  (nouvel onglet), cas sans numéro WhatsApp.

## API

Le frontend consomme uniquement l'API Laravel (`/api`, JSON, Bearer token)
décrite dans le contrat du projet — voir `src/lib/api.js`. Aucun backend
n'est simulé ici : sans backend en cours d'exécution, les pages affichent
l'erreur renvoyée par le proxy.
