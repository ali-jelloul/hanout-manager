# Hanout Manager

A SaaS platform for Moroccan neighbourhood grocery shops (*hanouts*): customer credit ledger (*الكريدي*), stock, cash register and payment reminders. Built as a personal portfolio project.

In Morocco, every hanout tracks customer credit in a paper notebook — who owes what, since when — and loses money to forgotten debts. Hanout Manager digitises that: credit balances per customer, payment reminders (with ready-to-send WhatsApp links), stock alerts, daily sales and a cash register, supplier debts and expenses, all in one place.

## Stack

- **Backend:** Laravel (current stable) / PHP 8.3, Sanctum Bearer auth, MariaDB
- **Frontend:** React 19 + Vite, plain CSS
- **UI:** French, money in MAD (dirhams) — modern emerald design (Plus Jakarta Sans, inline SVG icon set, light/dark mode)

## Features

- **Auth & roles** — register creates a Shop + admin user. Roles: `admin` (everything), `vendeur` (daily sales, credit and stock — no settings or team), `lecteur` (read-only). Enforced server-side (403) and in the UI.
- **Clients** — CRUD, each with a computed credit balance (debts − payments), top debtors list.
- **Crédit** — record a debt (achat à crédit) or a payment (partial or full, espèces/virement); balance and *reste à payer* per client; overpaying is rejected; debts older than 30 days are flagged as overdue.
- **Relances** — clients with outstanding balances, sorted by oldest debt, each with a polite French reminder message and a `wa.me` link (when the client has a phone number).
- **Produits / Stock** — CRUD with purchase/sale price, stock quantity, alert threshold and optional barcode; low-stock alerts.
- **Ventes / Caisse** — record a sale (cash or credit): server-computed totals, stock decreases automatically, a credit sale creates a debt on the client's balance; daily sales summary (cash vs credit).
- **Fournisseurs** — CRUD, supplier debts and payments against them.
- **Dépenses** — shop expenses by category (loyer, électricité, transport, autre) with totals.
- **Dashboard** — credit in progress, today's sales, cash in hand, low-stock alerts, top 5 debtors, recent movements, 6-month sales chart.
- **Paramètres** — shop profile, password change, team management (admin only, last-admin protection).

## Demo

Seeded demo shop **"Hanout Démo"**:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `demo@hanout.ma` | `password` |

The seed also includes demo `vendeur` and `lecteur` accounts (see `server/README.md`).

## Run locally

```bash
# Backend
cd server
cp .env.example .env   # set DB_DATABASE, DB_USERNAME, DB_PASSWORD
composer install
php artisan migrate:fresh --seed
php artisan serve       # http://127.0.0.1:8000

# Frontend
cd client
npm install
npm run dev             # http://127.0.0.1:5173 (proxies /api to the backend)
```

## Tests

```bash
cd server && php artisan test   # feature tests (auth, roles, credit math, sales, scoping)
cd client && npm test           # Vitest (credit/sale math, overdue, MAD formatting)
```
