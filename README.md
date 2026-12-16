# PulseAdmin — Back-office administrateur SaaS (Full-Stack Next.js)

[![PulseAdmin CI](https://github.com/Konrad-Chirel/pulseadmin/actions/workflows/ci.yml/badge.svg)](https://github.com/Konrad-Chirel/pulseadmin/actions/workflows/ci.yml)

**Démo en ligne** : [https://pulseadmin-iota.vercel.app](https://pulseadmin-iota.vercel.app)

Back-office d'administration complet conçu pour les fondateurs de produits digitaux (**Projet 4 du portfolio**), avec backend Next.js 15 App Router, authentification par session signée `HttpOnly` (`scrypt` + Google OAuth 2.0 + liens magiques à usage unique), contrôle d'accès **RBAC** réel, envoi d'e-mails transactionnels via **Resend**, et persistance **Supabase PostgreSQL** (RLS).

## Fonctionnalités
- **Authentification & Inscription (`/connexion`)** : inscription classique, connexion avec mots de passe hachés (`scrypt`), **Google OAuth 2.0**, lien magique, mot de passe oublié et protection anti-spam honeypot + anti brute-force.
- **Contrôle d'accès RBAC & Espace membre (`/espace-membre`)** : permissions appliquées côté API et UI (`Super admin`, `Admin`, `Support`, `Utilisateur`). Tout nouvel inscrit dispose d'un espace membre isolé sans accès au back-office.
- **Landing page interactive (`/`)** : présentation produit avec mini back-office interactif (filtres `7j/30j/90j`, cadenas de modération en direct, explorateur RBAC par rôle) et redirection vers `/connexion` ou `/dashboard`.
- **Vue d'ensemble (`/dashboard`)** : KPIs dynamiques (`7j` / `30j` / `90j`), graphique double axe interactif (`Revenus (€)` + `Inscriptions`), aperçu du journal d'activité et utilisateurs récents.
- **Utilisateurs (`/utilisateurs`)** : recherche, filtres (`Statut`, `Rôle`, `Plan`), tri multi-colonnes (`↑↓`), actions groupées, blocage/déblocage en 1 clic, tiroir complet (approbation, changement de rôle/forfait, e-mail réel Resend, réinitialisation) et export CSV protégé contre l'injection de formules.
- **Invitations & réinitialisation réelles (`/invitation`, `/reinitialiser`)** : liens signés HMAC-SHA256 à usage unique (`pulse_private.used_tokens`) envoyés par e-mail via **Resend**.
- **Journal d'activité (`/journal`)** : chronologie groupée par jour, pagination 10 éléments/page, **calendrier interactif** (jour, plage de dates, mois), alertes sécurité et export CSV.
- **Rôles & permissions (`/roles`)** : matrice RBAC expliquée en français, gestion des membres, création, renommage et suppression avec confirmation.
- **Paramètres (`/parametres/*`)** : `Général` (upload de logo sécurisé PNG/JPEG/WebP, sauvegarde JSON `POST` réservée Super admin), `Inscriptions & accès`, `Sécurité` (clé API Production, règles de session) et `Notifications`.
- **Finition lancement & conformité** : Politique de confidentialité (`/confidentialite`), CGU (`/cgu`), bannière RGPD cookies + Vercel Analytics conditionnel, page **404 interactive plein écran**, Error Boundaries, SEO par route (`sitemap.xml`, `robots.txt`, Open Graph, Twitter Card, Apple Icon) et CI GitHub Actions épinglée par SHA.

## Architecture Backend (`/api/*`)
- `GET /api/state` — état filtré selon les permissions RBAC + session
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/google`, `GET /api/auth/google/callback`, `GET /api/auth/magic`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `GET/POST /api/auth/reset-password`
- `POST /api/users/invite`, `GET/POST /api/users/accept-invite`, `PATCH /api/users/[id]`, `POST /api/users/bulk`
- `POST /api/roles`, `PATCH/DELETE /api/roles/[id]`
- `PATCH /api/settings`, `POST /api/settings/api-key`, `POST /api/alerts/[id]`
- `POST /api/backup`, `POST /api/reset`, `GET /api/keepalive`

## Configuration & lancement local
1. Copiez `.env.example` en `.env.local` et renseignez `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, ainsi que vos clés Supabase ([`supabase/schema.sql`](./supabase/schema.sql)).
2. Lancez le projet :
```bash
npm install
npm run dev
```

## Déploiement Vercel
Déploiement continu GitHub → Vercel activé sur `main`. Le cron quotidien `/api/keepalive` est configuré dans [`vercel.json`](./vercel.json).
