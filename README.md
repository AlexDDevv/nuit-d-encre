<h1 align="center">Nuit d'Encre</h1>

<p align="center">
  <em>La bibliothèque sociale des lecteurs nocturnes.</em><br>
  Gérez vos lectures, découvrez des livres, écrivez des critiques et progressez.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white">
  <img alt="GraphQL" src="https://img.shields.io/badge/GraphQL-Apollo%205-E10098?logo=graphql&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white">
</p>

---

## Sommaire

- [À propos](#à-propos)
- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Démarrage rapide](#démarrage-rapide)
- [Variables d'environnement](#variables-denvironnement)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [Modèle de données](#modèle-de-données)
- [API GraphQL](#api-graphql)
- [Gamification](#gamification)
- [Tests & CI](#tests--ci)
- [Déploiement](#déploiement)
- [Conventions de code](#conventions-de-code)
- [Licence](#licence)

---

## À propos

**Nuit d'Encre** est une plateforme sociale de bibliothèque en ligne : une SPA React
adossée à une API GraphQL. Chaque lecteur y tient sa bibliothèque, suit sa
progression de lecture, publie des critiques, recommande des ouvrages et gagne de
l'expérience — le tout dans une direction artistique nocturne assumée.

Le projet est un **monorepo pnpm** en deux workspaces (`app/frontend`,
`app/backend`), orchestré en développement par Docker Compose.

## Fonctionnalités

**Catalogue & découverte**

- Catalogue de livres et d'auteurs avec filtres (catégorie, format, langue, statut)
- **Recherche hybride** : la base locale, l'API Google Books et Open Library
  interrogées en parallèle, résultats fusionnés
- Import d'un livre depuis une source externe, avec page de prévisualisation
  (`/books/preview/:isbn13`) avant enregistrement
- Repérage des fiches importées à compléter (résumé par défaut, pagination
  manquante, format absent, catégorie « Autre »)
- Livres et auteurs similaires, livres aimés par les lecteurs suivis

**Bibliothèque personnelle**

- Statuts de lecture, dates de lecture et favoris
- **Import Goodreads** (`/library/import`) : le fichier est lu dans le navigateur,
  les livres absents du catalogue sont cherchés en arrière-plan
- **Carnet de lecture** : séances, page atteinte, notes privées ou partagées
- **Listes de lecture** publiques ou privées, ordonnables et annotées
- **Bilan de l'année** (`/bilan`), partageable en image
- Fiche livre enrichie côté serveur : note moyenne, nombre de critiques,
  présence en bibliothèque, critique déjà rédigée

**Social**

- Critiques de livres, commentaires et votes « utile »
- Recommandations d'ouvrages entre lecteurs
- **Citations** publiques ou privées, avec likes et masquage des spoilers
- Abonnements entre utilisateurs et **fil d'activité** (`/fil`)
- Profils publics (`/profil/:id`) et profil éditable (`/profil`) : hero, stats,
  progression, favoris, activité
- Notifications (`/notifications`) : abonnés, commentaires, votes, likes, modération

**Gamification**

- XP attribuée à chaque action, calcul de niveau, titres/badges débloqués
- Défi de lecture annuel, séries de jours de lecture et classement (`/classement`)

**Administration & modération**

- Panel admin (`/admin`) : dashboard analytique, utilisateurs, livres, auteurs,
  catégories, critiques, bannières de site, signalements
- Signalement de contenus par les lecteurs, traité par les administrateurs et
  les modérateurs
- Bannières contextuelles publiées côté public

**Compte & confidentialité**

- Authentification par e-mail/mot de passe (Argon2) ou **Google OAuth**
- Vérification de l'adresse e-mail et réinitialisation du mot de passe
- JWT en cookie HTTP-only, jamais exposé au JavaScript
- Réglages de confidentialité, **export RGPD** des données et effacement du compte,
  durées de conservation appliquées automatiquement
- Rate limiting sur les opérations sensibles

## Stack technique

|              | Technologies                                                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend** | React 19, Vite 6, TypeScript 5.9, React Router 7, Apollo Client 3, Tailwind CSS 4, CVA, Radix UI, React Hook Form, Motion, react-icons, Sonner |
| **Backend**  | Apollo Server 5, Express 5, TypeGraphQL, TypeORM, PostgreSQL 15, Argon2, JWT, class-validator, DataLoader, Pino, Cloudinary, Brevo (emails)    |
| **Outils**   | pnpm workspace, Docker Compose, ESLint, Prettier, jscpd, Vitest (front), Jest (back), GitHub Actions, PostHog (suivi d'erreurs)                |

## Démarrage rapide

### Prérequis

- **Docker** et **Docker Compose**
- **pnpm** 10.33 (via `corepack enable pnpm`) et **Node 24** si vous travaillez hors conteneur (version des images Docker et de la CI)
- Un compte **Cloudinary** (upload d'images) et, en option, des identifiants **Google OAuth** et une clé **Google Books**

### Installation

```bash
git clone git@github.com:AlexDDevv/Nuit-d-Encre.git
cd Nuit-d-Encre

# Fichiers d'environnement
cp app/backend/.env.sample app/backend/.env
cp app/frontend/.env.sample app/frontend/.env
# → renseigner les valeurs `change_me`

# Démarrage de la stack complète
docker compose up --build
```

| Service     | URL                                          |
| ----------- | -------------------------------------------- |
| Frontend    | http://localhost:5173                        |
| API GraphQL | http://localhost:3310 (proxifiée sur `/api`) |
| PostgreSQL  | `localhost:5433`                             |

Au premier démarrage, le backend applique les migrations TypeORM, crée
l'utilisateur admin (variables `ADMIN_*`) et seed les titres de gamification.
Ces trois étapes sont idempotentes.

> [!IMPORTANT]
> Le frontend appelle `/api`, proxifié vers `http://back:3310` par Vite. **Ce
> proxy n'existe que dans le réseau Docker** : lancer `pnpm dev` seul, hors
> Compose, ne permet pas de joindre l'API. Passez toujours par
> `docker compose up`.

### Données de démonstration

```bash
docker compose exec back pnpm seed:db   # jeu de données complet (vide les tables métier)
```

`SEED_PASSWORD` (mot de passe des comptes de démonstration) doit être renseigné
dans `app/backend/.env`.

## Variables d'environnement

### Backend — `app/backend/.env`

| Variable                                                                 | Rôle                                                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                               | `development` ou `production`                                                           |
| `APP_PORT`                                                               | Port du serveur HTTP (3310)                                                             |
| `DB_HOST` / `DB_PORT`                                                    | Hôte et port PostgreSQL (`db` / `5432` dans Docker)                                     |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD`                    | Connexion PostgreSQL                                                                    |
| `DB_MIGRATIONS_RUN`                                                      | Auto-run des migrations au démarrage (défaut : `true`)                                  |
| `JWT_SECRET`                                                             | Clé de signature des tokens JWT                                                         |
| `COOKIE_SECRET`                                                          | Clé de signature des cookies                                                            |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_USERNAME`                      | Admin créé au premier boot                                                              |
| `SEED_PASSWORD`                                                          | Mot de passe des comptes du seed (obligatoire pour le lancer)                           |
| `ALLOW_DESTRUCTIVE_SEED`                                                 | `true` pour autoriser le seed en `NODE_ENV=production` (préprod seulement)              |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Uploads d'images (signés côté serveur)                                                  |
| `CLOUDINARY_ROOT_FOLDER`                                                 | Dossier racine des images (`staging` en préprod)                                        |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`                              | OAuth Google (échange de code + audience)                                               |
| `GOOGLE_BOOKS_API_KEY`                                                   | Clé Google Books, facultative (sinon quota anonyme partagé)                             |
| `GOOGLE_BOOKS_DAILY_LIMIT`                                               | Budget quotidien d'appels Google Books (défaut : 800)                                   |
| `BREVO_API_KEY`                                                          | Envoi des emails ; sans elle en dev, ils s'affichent dans les logs. Obligatoire en prod |
| `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME`                                     | Expéditeur des emails                                                                   |
| `APP_URL`                                                                | Origine publique du front, pour les liens des emails                                    |
| `LOG_LEVEL`                                                              | Niveau des logs Pino (défaut : `info` en prod, `debug` en dev)                          |
| `POSTHOG_KEY` / `POSTHOG_HOST`                                           | Suivi d'erreurs, désactivé sans clé                                                     |

### Frontend — `app/frontend/.env`

| Variable                | Rôle                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `VITE_GOOGLE_CLIENT_ID` | Identifiant public du client OAuth Google (`GoogleOAuthProvider`) |
| `VITE_APP_ENV`          | `staging` en préprod (affiche le bandeau « Préprod »)             |
| `VITE_POSTHOG_KEY`      | Suivi d'erreurs, désactivé sans clé                               |

L'endpoint GraphQL est relatif (`/api`) : résolu par le proxy Vite en
développement, par nginx en production. Aucune clé Cloudinary n'est exposée au
navigateur — les uploads sont signés côté serveur.

## Scripts

### Racine

```bash
pnpm start            # docker compose up --build
pnpm format           # Prettier sur app/*/src (format:check en CI)
pnpm dup:check        # détection de copier-coller (jscpd)
pnpm deploy:staging   # déploie origin/test en préprod (back puis front)
pnpm deploy:prod      # déploie origin/main en prod (back puis front)
```

Les deux commandes de déploiement existent aussi par app : `deploy:staging:back`,
`deploy:staging:front`, `deploy:prod:back`, `deploy:prod:front`.

### Frontend (`app/frontend/`)

```bash
pnpm dev            # serveur de dev Vite (port 5173)
pnpm build          # tsc -b && vite build
pnpm preview        # prévisualisation du build
pnpm lint           # ESLint (--max-warnings 0)
pnpm test           # Vitest
```

### Backend (`app/backend/`)

```bash
pnpm start                # ts-node-dev avec hot reload
pnpm start:prod           # exécute le serveur compilé
pnpm build                # tsc → dist/
pnpm lint                 # ESLint (--max-warnings 0)
pnpm test                 # Jest
pnpm seed:db              # seed de démo (destructif)
pnpm migration:generate   # génère une migration TypeORM
pnpm migration:run        # applique les migrations
pnpm migration:revert     # annule la dernière migration
```

> [!TIP]
> Pour un simple contrôle de types côté backend,
> `pnpm --filter backend exec tsc --noEmit` suffit et prend ~4 s, là où
> `pnpm build` compile l'ensemble vers `dist/`.

## Architecture

```
Nuit-d-Encre/
├── app/
│   ├── frontend/                 # SPA React 19 + Vite
│   │   └── src/
│   │       ├── pages/            # Composants de page liés aux routes
│   │       ├── components/
│   │       │   ├── sections/     # Composants fonctionnels par domaine
│   │       │   │                 #   book, author, library, profile, reading,
│   │       │   │                 #   quote, bookList, moderation, admin…
│   │       │   ├── UI/           # Primitives réutilisables (Button, form,
│   │       │   │                 #   skeleton, loader, Banner, Diamond…)
│   │       │   └── hoc/          # Guards de route (Protected/Public/Staff)
│   │       ├── hooks/            # Custom hooks par domaine
│   │       ├── graphql/          # Queries & mutations Apollo
│   │       ├── contexts/         # AuthContext + provider
│   │       ├── config/           # Apollo Client, router, endpoint
│   │       ├── lib/              # cn(), slugify(), filterMaps, helpers
│   │       ├── types/            # Types partagés, par domaine
│   │       └── styles/           # Tailwind + design tokens CSS
│   │
│   └── backend/                  # Apollo Server 5 + TypeGraphQL + TypeORM
│       └── src/
│           ├── server.ts         # BDD → admin → titres → schéma → serveur
│           ├── http-app.ts       # Routes Express : /health, Apollo
│           ├── database/
│           │   ├── config/       # DataSource TypeORM
│           │   ├── entities/     # Entités TypeORM + TypeGraphQL
│           │   └── migrations/   # Migrations versionnées
│           ├── graphql/
│           │   ├── resolvers/    # Resolvers, par domaine
│           │   ├── dataloaders/  # DataLoaders par requête
│           │   ├── inputs/       # Input types (create/update)
│           │   └── queries/      # Types d'entrée de recherche
│           ├── services/         # auth, gamification, carnet, listes,
│           │                     #   notifications, modération, RGPD, emails,
│           │                     #   catalogues externes, Cloudinary
│           ├── middlewares/      # authChecker, rate limiter, limites de
│           │                     #   requête, format des erreurs
│           ├── utils/            # factories, autorisations, table XP
│           └── scripts/          # seeds (admin, titres, base de démo)
│
├── docs/                         # Review technique, roadmap, déploiement
├── compose.yaml                  # front + back + PostgreSQL 15
└── pnpm-workspace.yaml
```

### Choix structurants

**Une seule API, un seul endpoint.** Tout passe par GraphQL sur `/api` — pas de
REST (hors `/health`, pour la supervision), pas d'Axios. Le frontend n'a qu'un client Apollo, configuré avec
`credentials: "include"` pour les cookies HTTP-only.

**Cache Apollo hybride.** Par défaut `cache-and-network` (watchQuery) /
`cache-first` (query), pour une navigation instantanée. Les vues à fraîcheur
critique — `whoami`, bannières, favoris — déclarent explicitement
`fetchPolicy: "network-only"` dans leur hook. La fraîcheur post-mutation est
assurée par les `refetchQueries`.

**La logique de fetch vit dans les hooks.** Un hook par domaine
(`useBookData`, `useUserBooksData`, `useAuthorMutations`…) : les composants ne
manipulent jamais directement une query Apollo.

**Un seul état global : l'authentification.** `AuthContext` hydraté au montage
par la query `WHOAMI`. Tout le reste est de l'état local (`useState`,
`useReducer`) ou du cache serveur.

**Champs calculés côté serveur.** `averageRating`, `reviewCount`,
`hasUserReviewed`, `isInLibrary` sont des FieldResolvers — le frontend ne
recalcule rien.

**Lazy loading systématique.** Toutes les pages sauf l'accueil sont chargées à
la demande, avec un skeleton dédié par page ou un loader thématique.

**Identifiants UUID.** Toutes les entités ont une PK UUID
(`gen_random_uuid()`). Les URLs sont de la forme `/<uuid>-<slug>` et l'id est
extrait par `slug.slice(0, 36)`.

## Modèle de données

Les entités TypeORM servent aussi de types GraphQL via TypeGraphQL ; les champs
privés et les tables techniques (`XpGrant`, `EmailToken`) ne sont pas exposés.

| Domaine          | Entités                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Utilisateur**  | `User`, `UserBook` (bibliothèque), `ReadingSession` (carnet), `UserActions` (journal d'activité), `UserFollow`, `EmailToken`, `LibraryImport`, `LibraryImportRow` (import Goodreads) |
| **Livre**        | `Book`, `BookReview`, `BookReviewComment`, `BookReviewVote`, `BookRecommendation`, `Quote`, `QuoteLike`, `BookList`, `BookListItem` |
| **Référentiel**  | `Author`, `Category`                                                                                                                |
| **Site**         | `SiteBanner`, `Report` (signalements)                                                                                               |
| **Gamification** | `Title`, `ReadingGoal` (défi annuel), `XpGrant` (déduplication de l'XP)                                                             |

Contraintes notables : unicité `(user, book)` sur `BookReview` — une seule
critique par utilisateur et par livre, garantie en base ; unicité du nom complet
sur `Author`.

Le schéma est géré par **migrations** (`synchronize: false`), jouées au
démarrage en dev comme en prod, sauf si `DB_MIGRATIONS_RUN="false"`. Le schéma
initial est rejoué au boot après un `docker compose down -v`.

## API GraphQL

Les resolvers TypeGraphQL sont organisés par domaine :

| Domaine          | Resolvers                                                                                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Utilisateur**  | `Auth`, `AccountEmail`, `UserBooks`, `ReadingSessions`, `YearInReview`, `Profile`, `UserActions`, `Feed`, `Follow`, `Notifications`, `Privacy`, `LibraryImport` |
| **Livre**        | `Books`, `BookSearch`, `BookReviews`, `BookReviewComments`, `BookReviewVotes`, `BookRecommendations`, `Recommendations`, `Quotes`, `BookLists`, `BookListItem` |
| **Référentiel**  | `Authors`, `Category`                                                                                                                                          |
| **Gamification** | `Title`, `Leaderboard`, `ReadingGoal`, `XpRewards`                                                                                                             |
| **Transverse**   | `Admin`, `Stats`, `SiteBanners`, `Report`, `Moderation`                                                                                                        |

L'autorisation passe par le décorateur `@Authorized()` et le
`customAuthChecker`, qui lit le cookie JWT à chaque requête. Le fichier
`schema.gql` est **auto-généré** (`emitSchemaFile: true`) en développement — ne
pas l'éditer à la main.

## Gamification

Chaque action gratifiante crédite de l'XP (table `utils/actionsXpMap.ts`), le
niveau est dérivé du total, et les titres se débloquent par palier.

| Action                         | XP                          |
| ------------------------------ | --------------------------- |
| Critique rédigée               | 100                         |
| Livre terminé                  | 70                          |
| Livre ajouté au catalogue      | 50                          |
| Livre recommandé               | 50                          |
| Fiche livre/auteur complétée   | 50                          |
| Bonus critique détaillée       | +50                         |
| Auteur ajouté                  | 30                          |
| Livre ajouté à la bibliothèque | 30                          |
| Livre importé                  | 30                          |
| Vote « critique utile » reçu   | 20                          |
| Série de 7 jours de lecture    | 50                          |
| Bibliothèque importée          | 100 (une seule fois)        |
| Citation relevée               | 20                          |
| Première liste publique        | 20                          |
| Jour de lecture                | 5                           |
| Like reçu sur une citation     | 5                           |
| Défi annuel atteint            | 10 par livre visé (500 max) |

Le bonus de critique détaillée s'applique au-delà de 200 caractères de texte.
Chaque gain est tracé dans `UserActions` avec son horodatage ; ce journal est
purgé au-delà de 13 mois.

Une action ne rapporte qu'**une seule fois par cible** : chaque gain porte une
clé stable (le livre, l'ISBN, l'auteur, ou le couple critique/votant) et une
contrainte d'unicité en base (table `xp_grant`) l'empêche d'être crédité deux fois. Retirer puis
remettre une recommandation ne rapporte donc rien de plus, alors que
recommander un autre livre crédite normalement.

## Tests & CI

```bash
pnpm --filter frontend test    # Vitest
pnpm --filter backend test     # Jest
```

La CI GitHub Actions (`.github/workflows/ci.yml`) s'exécute sur les pushs vers
`test` et `main`, ainsi que sur les pull requests visant ces branches, en deux
jobs parallèles sous Node 24 (même version que les images Docker) :

- **Frontend** — formatage (Prettier) et duplication (jscpd) des deux workspaces,
  lint (ESLint), tests (Vitest), build (`tsc -b` + Vite)
- **Backend** — lint (ESLint), typecheck (`tsc --noEmit`), tests (Jest)

Les étapes sont ordonnées de la moins coûteuse à la plus coûteuse pour échouer
au plus tôt, le lint est strict (`--max-warnings 0` : un avertissement fait
échouer la CI) et chaque job a un `timeout-minutes`. Pas de hooks git locaux
(husky) : la CI fait foi. La branche `main` est protégée par un ruleset —
force push et suppression interdits, les deux checks doivent être verts. Comme
un check est attaché à un commit, le flux est : pousser sur `test`, attendre la
CI verte, puis pousser le **même** commit sur `main`.

Les tests visent le sensible plutôt que la couverture exhaustive.

**Backend (Jest)** — authentification (connexion, session JWT, changement de mot
de passe, OAuth Google), contrôle d'accès (`auth-checker`, propriétaire/admin),
gamification (attribution d'XP et déduplication par cible), RGPD (export et
effacement de compte), rate limiter, et les mutations sensibles des resolvers
(bibliothèque, carnet, critiques, votes, citations, listes, modération,
abonnements…). Les accès TypeORM sont simulés : pas de base de données requise.

**Frontend (Vitest)** — logique pure uniquement : agrégation et libellés du
journal d'activité, liens du fil, mappings de filtres envoyés à l'API, règles de
robustesse des mots de passe (miroir du backend) et helpers `lib/`. Pas de tests
de composants : il faudrait jsdom et Testing Library pour peu de valeur.

## Déploiement

Deux environnements **CapRover**, chacun lié à une branche et composé de trois
apps : `db` (PostgreSQL), `back` (Node) et `front` (nginx servant le SPA et
proxifiant `/api` vers le backend sur le réseau interne : même origine, cookie
`SameSite=Strict` préservé). Aucun secret dans le repo : les valeurs sensibles
sont saisies dans le dashboard CapRover.

| Environnement | Branche | Commande              |
| ------------- | ------- | --------------------- |
| Préprod       | `test`  | `pnpm deploy:staging` |
| Production    | `main`  | `pnpm deploy:prod`    |

Le script déploie la branche distante, jamais des commits locaux non poussés.

Procédure complète, matrice des variables dev/prod et installation du serveur :
[`docs/deployment-caprover.md`](docs/deployment-caprover.md),
[`docs/caprover-setup.md`](docs/caprover-setup.md) et
[`docs/staging-setup.md`](docs/staging-setup.md).

## Conventions de code

- **Indentation 4 espaces**, Prettier avec `prettier-plugin-tailwindcss` (tri
  automatique des classes)
- **TypeScript strict** sur les deux workspaces, `noUnusedLocals` et
  `noUnusedParameters` actifs
- **Alias `@/*` → `src/*`** côté frontend
- **Pas de types inline** — les types, props incluses, vivent dans
  `src/types/<domaine>.ts`
- **Composants** : organisation par domaine dans `components/sections/`, UI
  générique dans `components/UI/` ; réutiliser les primitives partagées plutôt
  que recopier le markup
- **Icônes** : `react-icons` exclusivement (set `react-icons/lu` pour les
  équivalents Lucide) ; primitif SVG inline `UI/Icon` pour les glyphes sur mesure
- **Formulaires** : React Hook Form, validés côté client (règles RHF) et côté
  serveur (`class-validator`)
- **pnpm uniquement** — le workspace est déclaré dans `pnpm-workspace.yaml`

Le fichier [`CLAUDE.md`](CLAUDE.md) détaille l'architecture, les patterns et les
pièges du projet.

## Licence

Aucune licence open source. Le code est publié à titre de démonstration :
tous droits réservés, la réutilisation, la modification et la redistribution ne
sont pas autorisées sans accord préalable.
