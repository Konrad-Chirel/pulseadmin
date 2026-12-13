# PulseAdmin — Back-office administrateur SaaS (Full-Stack Next.js)

Back-office d'administration complet conçu pour les fondateurs de produits digitaux (**Projet 4 du portfolio**), avec backend Next.js App Router, authentification par session signée `HttpOnly`, envoi réel d'e-mails transactionnels via **Resend**, et persistance serveur + **Supabase PostgreSQL**.

## Fonctionnalités
- **Vue d'ensemble (`/`)** : KPIs dynamiques (`7j` / `30j` / `90j`), graphique double axe interactif (`Revenus (€)` + `Inscriptions`), aperçu du journal d'activité et utilisateurs récents.
- **Utilisateurs (`/utilisateurs`)** : recherche, filtres (`Statut`, `Rôle`, `Plan`), tri multi-colonnes (`↑↓`), actions groupées, blocage/déblocage en 1 clic avec modale et motif, tiroir complet (approbation, changement de rôle et de forfait, compositeur d'e-mail réel via Resend, réinitialisation mot de passe par lien signé) et export CSV.
- **Invitations & réinitialisation réelles (`/invitation`, `/reinitialiser`)** : liens signés HMAC-SHA256 envoyés par e-mail via **Resend** permettant à un membre invité d'activer réellement son compte (`Invité` → `Actif`) ou de définir un nouveau mot de passe.
- **Journal d'activité (`/journal`)** : chronologie groupée par jour, pagination stricte 10 éléments/page, **calendrier interactif** (par jour, plage de dates et par mois), compteurs dynamiques, alertes sécurité avec suspension directe et export CSV.
- **Rôles & permissions (`/roles`)** : 4 rôles en rangée horizontale, matrice de permissions expliquées en français, gestion des membres, création, renommage et suppression avec confirmation.
- **Paramètres (`/parametres/*`)** : `Général` (upload de logo image, sauvegarde complète JSON), `Inscriptions & accès` (modes d'accès, méthodes OAuth/2FA/Lien magique, domaines autorisés, bannière globale Mode maintenance), `Sécurité` (règles de session, clé API Production générée par `crypto.randomBytes` + copie) et `Notifications` (préférences reliées à la cloche).
- **Connexion (`/connexion`)** : authentification serveur par cookie signé `HttpOnly` (`E-mail & mot de passe`, `Google OAuth`, `Lien magique` par e-mail, `Mot de passe oublié`).
- **Mobile-first** : navigation basse unique à 5 onglets, déconnexion en haut à droite, cartes KPI plein écran et modales adaptatives.

## Architecture Backend (`/api/*`)
- `GET /api/state` — état synchronisé + session + statut Resend/stockage
- `POST /api/auth/login`, `GET /api/auth/magic`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `GET/POST /api/auth/reset-password`
- `POST /api/users/invite`, `GET/POST /api/users/accept-invite`, `PATCH /api/users/[id]`, `POST /api/users/bulk`
- `POST /api/roles`, `PATCH/DELETE /api/roles/[id]`
- `PATCH /api/settings`, `POST /api/settings/api-key`, `POST /api/alerts/[id]`
- `GET /api/backup`, `POST /api/reset`, `GET /api/keepalive`

## Configuration & lancement local
1. Copiez `.env.example` en `.env.local` et renseignez `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` et `RESEND_API_KEY` (et vos clés Supabase si vous souhaitez la persistance PostgreSQL cloud via [`supabase/schema.sql`](./supabase/schema.sql)).
2. Lancez le projet :
```bash
npm install
npm run dev
```

## Déploiement Vercel
Ajoutez les variables de `.env.example` dans les paramètres du projet Vercel. Le cron quotidien `/api/keepalive` est déjà configuré dans [`vercel.json`](./vercel.json).
