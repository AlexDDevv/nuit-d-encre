# Nuit d'Encre

Plateforme sociale de bibliothèque en ligne (SPA + API GraphQL) permettant aux utilisateurs de gérer leurs lectures, découvrir des livres, écrire des critiques, recommander des ouvrages et progresser via un système de gamification (XP, niveaux, titres).

## Commands

### Développement (depuis la racine)

```bash
docker compose up --build   # Démarre tous les services (frontend, backend, BDD)
docker compose up           # Démarre sans rebuild
docker compose down         # Arrête les services
docker compose exec back pnpm seed:db   # Seed de démo complet dans le conteneur back (destructif : vide les tables métier)

pnpm --filter backend test  # Tests d'un seul workspace depuis la racine
pnpm --filter frontend test
pnpm format                 # Prettier sur app/*/src (format:check en CI)
pnpm dup:check              # Copier-coller entre fichiers (jscpd, .jscpd.json), en CI
```

Avant de pousser, ce que la CI vérifiera : `pnpm format:check` et `pnpm dup:check` (racine), `pnpm lint` + `pnpm test` dans les deux workspaces, `pnpm build` (front) et `pnpm exec tsc --noEmit` (back).

### Frontend (`app/frontend/`)

```bash
pnpm dev       # Dev server sur le port 5173
pnpm build     # Build TypeScript + Vite
pnpm test      # Suite Vitest
pnpm lint      # ESLint (--max-warnings 0)
pnpm preview   # Prévisualisation du build
```

### Backend (`app/backend/`)

```bash
pnpm start          # Dev server avec ts-node-dev (hot reload)
pnpm test           # Suite Jest
pnpm lint           # ESLint (src/, --max-warnings 0)
pnpm build          # Compile TypeScript → dist/
pnpm start:prod     # Démarre le serveur compilé
pnpm seed:db        # Seed de démo complet (utilisateurs, follows, critiques, commentaires…)
```

### Roadmap

La roadmap à jour (état, benchmark des applis concurrentes, paliers) est dans `docs/2026-05-31-review-technique-et-roadmap.md`. La tenir à jour quand une fonctionnalité est livrée.

### README

Mettre à jour `README.md` dans le même lot que le changement quand celui-ci touche une version majeure, une variable d'environnement, un script, le déploiement, le barème d'XP, une entité ou un resolver, ou livre une fonctionnalité visible. Pas de totaux (« 13 entités »), qui se périment.

## Architecture

```
Nuit-d-Encre/
├── app/
│   ├── frontend/                         # React 19 + Vite SPA
│   │   └── src/
│   │       ├── App.tsx                   # Layout racine (sidebar + contenu + toasts)
│   │       ├── main.tsx                  # Point d'entrée (StrictMode, HelmetProvider, Apollo, Auth)
│   │       ├── components/
│   │       │   ├── sections/             # Composants fonctionnels par domaine
│   │       │   │   ├── book/             # Cartes livre, formulaires, critiques, recommandations
│   │       │   │   ├── author/           # Cartes auteur, formulaires
│   │       │   │   ├── library/          # Bibliothèque utilisateur, favoris (favoriteBook/)
│   │       │   │   ├── profile/          # Page profil : hero, stats, progression, favoris, édition (editProfile/, hero/)
│   │       │   │   ├── admin/            # Panel admin : onglets (tabs/), banners/, categories/, reviews/, dashboard/, ui/
│   │       │   │   ├── notification/     # Cloche (sidebar, en-tête mobile), panneau, ligne et liste (page /notifications)
│   │       │   │   ├── reading/          # Carnet : saisie rapide (ReadingSessionDialog), progression, « Ma lecture », journal
│   │       │   │   ├── bookList/         # Listes : cartes, mosaïque, en-tête, livres d'une liste, formulaire, « Ajouter à une liste », vue Listes de la bibliothèque, vitrine de la fiche livre
│   │       │   │   ├── yearInReview/         # Bilan de l'année : lecteur plein écran (YearInReviewPlayer, YearInReviewShell), slides/, partage (ShareActions, drawSummaryImage en canvas)
│   │       │   │   ├── libraryImport/    # Import Goodreads : choix du fichier (FilePicker, dépôt), aperçu, suivi, rapport, entrées de la bibliothèque (ImportLink, RunningImportBanner, EmptyLibrary), textes par étape (importCopy)
│   │       │   │   ├── recommendation/   # Découverte : SimilarBooks (fiche livre), SimilarAuthors (fiche auteur), LikedByFollowing (fil)
│   │       │   │   ├── quote/            # Citations : formulaire (QuoteFormDialog), carte, like, section de la fiche (onglets « Les plus aimées », « Récentes », « Mes citations »), « Mes citations » dans « Ma lecture »
│   │       │   │   ├── shared/           # Primitives partagées entre pages détail (Diamond via UI, CollectionSeam, SectionHairline, FicheManagementBar, Notice)
│   │       │   │   ├── sidebar/          # Navigation latérale (collapsible, localStorage), tablette et desktop
│   │       │   │   ├── mobileNav/        # Sous md : en-tête, barre de 5 onglets en bas, panneau « Plus » (rendu par Sidebar ; pages tirées de data/navigation.ts)
│   │       │   │   ├── auth/             # Formulaires connexion/inscription
│   │       │   │   └── form/             # Champs de formulaire partagés
│   │       │   ├── UI/                   # Composants UI réutilisables
│   │       │   │   ├── form/             # Inputs, selects (CVA-based)
│   │       │   │   ├── skeleton/         # Squelettes de chargement par page
│   │       │   │   ├── Button/           # Composant bouton avec variantes CVA
│   │       │   │   ├── Banner/           # Bannière contextuelle (XP, completion)
│   │       │   │   └── error/            # ErrorElement (erreur globale : 404, etc.), ErrorScreen
│   │       │   └── hoc/                  # Higher-order components (guards de route)
│   │       │       ├── ProtectedRoute.tsx  # Requiert authentification
│   │       │       ├── PublicRoute.tsx     # Redirige si déjà connecté
│   │       │       └── StaffRoute.tsx      # Requiert rôle admin ou modérateur (panel ; le modérateur n'y voit que « Signalements »)
│   │       ├── pages/                    # Composants de page liés aux routes
│   │       │   ├── books/                # Books, BookDetails, BookScribe, BookUpdate, BookPreview
│   │       │   ├── authors/              # Authors, AuthorDetails, AuthorScribe, AuthorUpdate
│   │       │   ├── Auth.tsx              # Page login/register
│   │       │   ├── UserLibrary.tsx       # Bibliothèque personnelle
│   │       │   ├── LibraryImport.tsx     # Import Goodreads : l'étape affichée se déduit de l'import en base
│   │       │   ├── UserProfile.tsx       # Profil utilisateur (public + privé) — implémenté + câblé
│   │       │   ├── Admin.tsx             # Panel admin (8 onglets + analytics ; le modérateur n'a que « Signalements ») — implémenté + câblé
│   │       │   └── TermsOfUse.tsx
│   │       ├── hooks/                    # Custom React hooks organisés par domaine
│   │       │   ├── book/                 # useBookData, useBookMutations, etc.
│   │       │   ├── author/               # useAuthorData, useAuthorMutations
│   │       │   ├── userBook/             # useUserBooksData, useUserBookMutations
│   │       │   ├── category/             # useCategoryData
│   │       │   ├── auth/                 # useAuthContext
│   │       │   ├── responsive/           # useMediaQuery (+ useIsBelow/useIsAbove)
│   │       │   ├── modal/                # useModalTransition, useModalLock (défilement bloqué, Échap, focus retenu puis rendu)
│   │       │   ├── storage/              # useLocalStorage
│   │       │   ├── toast/                # useToast
│   │       │   └── search/               # useDebounce
│   │       ├── graphql/                  # Définitions Apollo (queries & mutations)
│   │       │   ├── book/                 # book.ts, book-search.ts, book-review.ts, book-review-vote.ts, book-recommendation.ts
│   │       │   ├── author/
│   │       │   ├── user/                 # auth.ts (WHOAMI, LOGIN, REGISTER, LOGOUT), userBook.ts, profile.ts
│   │       │   ├── category/
│   │       │   ├── admin/                # stats, activité, listes paginées, mutations de suppression
│   │       │   └── banner/               # bannières de site (CRUD admin + bannière active publique)
│   │       ├── contexts/
│   │       │   ├── AuthContext.ts        # Type AuthContextType
│   │       │   └── AuthContextProvider.tsx  # Provider avec query WHOAMI + mutation LOGOUT
│   │       ├── config/
│   │       │   ├── client.tsx            # Apollo Client (cache-and-network hybride, credentials: include)
│   │       │   ├── config.ts             # Endpoint GraphQL (/api)
│   │       │   └── router.tsx            # React Router v7 avec lazy loading + guards
│   │       ├── constants/
│   │       │   └── bookStatus.ts         # Mapping statuts de lecture (icônes + classes des tokens status-*)
│   │       ├── types/                    # Un fichier par domaine, re-exportés par types.ts
│   │       │   ├── types.ts              # Barrel : export * de chaque domaine
│   │       │   └── user.ts, book.ts, author.ts, admin.ts, banner.ts, feed.ts, ui.ts…
│   │       ├── lib/                      # Logique pure (couverte par Vitest)
│   │       │   ├── utils.ts              # cn(), slugify(), hasIncompleteInfo(), getRatingClasses(), aria labels
│   │       │   ├── filterMaps.ts         # Mappings format/langue/statut/pays pour filtres
│   │       │   ├── profileActivity.ts    # describeAction(), timeBucket(), formatRelativeDate()
│   │       │   ├── password.ts           # Règles de robustesse (miroir de utils/password-policy.ts backend)
│   │       │   ├── banner.ts             # Variantes de bannière + blankDraft() de l'éditeur admin
│   │       │   ├── image.ts              # prepareImageForUpload() (réduction WebP avant envoi, règle planImageResize), MAX_IMAGE_BYTES
│   │       │   ├── spoiler.ts            # parseSpoilers(), wrapSpoiler() : balises ||…|| (rendu : sections/shared/spoiler/)
│   │       │   ├── quote.ts              # QUOTE_MAX_LENGTH, quotePageRule()
│   │       │   ├── goodreadsCsv.ts       # parseGoodreadsExport() : livres d'un export Goodreads lus dans le navigateur (critiques, notes privées et étagères n'en sortent pas)
│   │       │   ├── libraryImport.ts      # Bornes de l'import, fileRefusal(), summarizeDraft(), importOutcome(), launchedLabel()
│   │       │   ├── format.ts             # formatNumber() (« 1 500 »), countOf() (« 3 livres »), pluralOf() (« livres »)
│   │       │   ├── isbn.ts               # hasValidIsbn13Checksum(), toIsbn13() (ISBN-10 converti, clé fausse refusée)
│   │       │   ├── navigation.ts         # isOnPath(), scribeTarget(), loginHref() / registerHref(), redirectTarget() (retour après connexion, chemin interne seulement)
│   │       │   ├── errorReporting.ts     # reportError() / startErrorReporting() : PostHog chargé à la première erreur
│   │       │   ├── telemetryPrivacy.ts   # withoutUrlQueries() : jetons d'URL retirés avant envoi
│   │       │   └── downloadJson.ts       # Téléchargement de l'export RGPD
│   │       ├── styles/
│   │       │   ├── index.css             # Point d'entrée : imports seuls, dans l'ordre de la cascade
│   │       │   ├── tokens.css            # @theme static : typo, tracking, ombres, couleurs (surfaces, états, statuts)
│   │       │   ├── base.css              # html/body, scrollbar, focus clavier de repli
│   │       │   ├── utilities.css         # @utility maison : filet, grain, no-scrollbar, ornements typographiques
│   │       │   ├── motion.css            # Modales, fade-up, spinner
│   │       │   ├── ornaments.css         # Animations décoratives (chandelle, sceau, podium…) + mouvement réduit
│   │       │   ├── toast.css             # Sonner habillé par les tokens d'état
│   │       │   ├── fonts.css             # Polices auto-hébergées
│   │       │   └── loader-nocturne.css   # Loaders (importé par NocturneLoader)
│   │       └── data/                     # Données statiques (navigation.ts : pages de la sidebar et de la nav mobile ; socials.ts)
│   │
│   └── backend/                          # Apollo Server 5 + TypeGraphQL + TypeORM
│       └── src/
│           ├── server.ts                 # Initialisation (BDD → admin → titres → schema → Express + Apollo, SIGTERM)
│           ├── http-app.ts               # mountRoutes() : /health, /api/health, Apollo (expressMiddleware), erreurs HTTP
│           ├── types/
│           │   └── types.ts              # Enums et types partagés backend (UserRole, UserActionType, Context)
│           ├── database/
│           │   ├── config/datasource.ts  # Configuration TypeORM DataSource (PostgreSQL)
│           │   ├── entities/             # Entités TypeORM + TypeGraphQL
│           │   │   ├── user/             # User, UserBook, UserActions, UserFollow, ReadingSession (carnet de lecture), EmailToken, XpGrant (déduplication de l'XP)
│           │   │   ├── book/             # Book, BookReview, BookReviewComment, BookReviewVote, BookRecommendation, Quote, QuoteLike, BookList, BookListItem
│           │   │   ├── author/           # Author
│           │   │   ├── category/         # Category
│           │   │   ├── banner/           # SiteBanner
│           │   │   ├── gamification/     # Title, ReadingGoal (défi annuel)
│           │   │   └── moderation/       # Report (signalements), moderation-columns (colonnes de masquage partagées)
│           │   ├── filteredResults/      # Types TypeGraphQL pour pagination (BooksResult, etc.)
│           │   └── migrations/           # Migrations TypeORM (jouées au boot)
│           ├── graphql/
│           │   ├── resolvers/            # Resolvers TypeGraphQL
│           │   │   ├── user/             # AuthResolver, AccountEmailResolver (vérification d'email, mot de passe oublié), UserBooksResolver, ProfileResolver, UserActionsResolver, FeedResolver, FollowResolver, PrivacyResolver (RGPD), ReadingSessionsResolver (carnet : sessions et notes), YearInReviewResolver (bilan de l'année), NotificationsResolver (notifications calculées à la lecture)
│           │   │   ├── book/             # BooksResolver, BookReviewsResolver, BookReviewCommentsResolver, BookReviewVotesResolver, BookRecommendationsResolver, BookSearchResolver, QuotesResolver (citations et likes), BookListsResolver + BookListItemResolver (listes de lecture), RecommendationsResolver (similarBooks, similarAuthors, likedByFollowing)
│           │   │   ├── author/           # AuthorsResolver
│           │   │   ├── category/         # CategoryResolver
│           │   │   ├── admin/            # AdminResolver (adminStats, recentActivity, listes/suppressions)
│           │   │   ├── banner/           # SiteBannersResolver (CRUD admin + activeSiteBanner public)
│           │   │   ├── stats/            # StatsResolver (compteurs publics du site)
│           │   │   ├── gamification/     # TitleResolver, LeaderboardResolver (classement SQL : mois / depuis toujours), ReadingGoalResolver (défi annuel), XpRewardsResolver (barème public)
│           │   │   └── moderation/       # ReportResolver (signaler), ModerationResolver (file et décisions de l'équipe)
│           │   ├── dataloaders/          # DataLoaders par requête (compteurs, follows, titres, currentPage/noteCount du carnet)
│           │   ├── inputs/               # Input types TypeGraphQL (create/, update/)
│           │   └── queries/              # Types d'entrée pour les queries de recherche
│           ├── services/                 # Logique métier
│           │   ├── auth-service.ts       # Register, login, whoami (Argon2 + JWT)
│           │   ├── grind/
│           │   │   ├── grant-xp-service.ts  # Attribution XP et calcul de niveau
│           │   │   ├── total-xp.ts          # XP cumulée depuis le niveau (classement)
│           │   │   └── user-xp-service.ts   # Mapping XP → niveau
│           │   ├── gamification/
│           │   │   └── reading-goal-service.ts  # Défi annuel : comptage, XP à l'atteinte
│           │   ├── reading/
│           │   │   ├── reading-cycle.ts      # applyStatusTransition() : relecture ou correction à la sortie de « lu »
│           │   │   ├── reading-xp-service.ts # XP du jour et série de 7 jours (aujourd'hui ou hier seulement)
│           │   │   ├── reading-streak.ts     # Calcul de la série de jours consécutifs
│           │   │   └── shared-note-action.ts # syncSharedNoteAction() : action de fil d'une note partagée
│           │   ├── bookLists/
│           │   │   ├── book-list-publication.ts  # syncBookListPublication() : annonce du fil et XP de première liste publique
│           │   │   ├── book-list-positions.ts    # compactBookListPositions() : positions 0…n-1 sans trou
│           │   │   └── find-visible-list.ts      # findVisibleList() : liste lisible ou 404
│           │   ├── recommendations/
│           │   │   ├── dominant-category.ts   # pickDominantCategory() : catégorie d'un auteur, « Autre » exclue
│           │   │   ├── similar-books.ts       # findSimilarBooks() + orderNotInLibraryFirst()
│           │   │   ├── similar-authors.ts     # findSimilarAuthors()
│           │   │   └── liked-by-following.ts  # findLikedByFollowing() : recommandé, favori ou noté ≥ 4 par mes abonnements
│           │   ├── notifications/
│           │   │   ├── notification-sources.ts  # Sources en SQL (abonnés, commentaires, votes utiles et likes groupés, issue de mes signalements, masquage de mes contenus), pastille, « vu »
│           │   │   └── merge-notifications.ts   # Fusion pure : tri total, page, isNew
│           │   ├── yearInReview/
│           │   │   ├── year-in-review-rules.ts    # Disponibilité (1er décembre, Paris), série dans l'année, mois, classements
│           │   │   └── year-in-review-service.ts  # buildYearInReview() : agrégats SQL de l'année
│           │   ├── libraryImport/
│           │   │   ├── import-plan.ts            # Règles pures : toImportRow(), matchCatalogue(), planImport(), ratingDate()
│           │   │   ├── library-import-service.ts # createLibraryImport(), importFromCatalogue(), completeIfDone()
│           │   │   ├── external-search.ts        # searchNextRows() : Open Library puis Google Books, panne ≠ introuvable ; importedDetails()
│           │   │   ├── open-library-import.ts    # Client Open Library des imports : 1 requête/s, lots d'ISBN, pause croissante en cas de panne
│           │   │   ├── google-books-import.ts    # Google Books en dernier recours, 300 appels par jour
│           │   │   └── library-import-worker.ts  # Boucle de fond (server.ts), une recherche par import et par tour
│           │   ├── quotes/
│           │   │   └── quote-feed-action.ts  # syncQuoteSharedAction(), removeBookQuoteActions() : action de fil des citations publiques
│           │   ├── rgpd/
│           │   │   ├── export-service.ts      # Portabilité : export JSON des données (`relationLoadStrategy: "query"` : jointes, les relations se multiplient)
│           │   │   ├── erasure-service.ts     # Effacement du compte (transaction)
│           │   │   ├── retention-policy.ts    # Durées : journal 13 mois, compte inactif 3 ans, préavis 30 jours
│           │   │   ├── retention-service.ts   # Purge du journal, préavis puis effacement des inactifs
│           │   │   └── retention-scheduler.ts # Passage quotidien dans le process du back
│           │   ├── monitoring/
│           │   │   ├── error-reporting.ts     # reportError() : suivi d'erreurs PostHog (no-op sans POSTHOG_KEY)
│           │   │   └── health.ts              # checkHealth() : ping de la base, 200 ou 503
│           │   ├── cloudinary.service.ts # Upload images (avatar, bannière, couverture)
│           │   └── books/
│           │       ├── google-books.service.ts    # Intégration API Google Books ; `googleBooks`, instance unique (budget commun), `lookup()` strict
│           │       ├── open-library.service.ts    # Intégration API Open Library
│           │       ├── imported-book.ts           # IMPORTED_SUMMARY_PLACEHOLDER, isImportedBookIncomplete() (XP de complétion)
│           │       ├── create-imported-book.ts    # createImportedBook() : fiche venue d'un catalogue externe (couverture, auteur, catégorie), sans XP ; titre unique par auteur
│           │       ├── guess-category.ts          # guessCategory() : catégorie d'un import, genre dominant des étiquettes, sinon null (« Autre »)
│           │       └── isbn-lookup.ts             # mergeIsbnLookup() : fiche d'un ISBN fusionnée (OL d'abord, Google Books pour le reste)
│           ├── middlewares/
│           │   ├── auth-checker.ts       # AuthChecker TypeGraphQL (JWT via cookie)
│           │   ├── rate-limiter.ts       # Fenêtre fixe en mémoire (login, register, googleAuth, importBook)
│           │   ├── error-handler.ts      # Classe AppError (message + statusCode)
│           │   ├── format-error.ts       # formatError Apollo : code déduit du statut, erreurs inconnues masquées en prod
│           │   └── query-limits.ts       # Règle de validation : profondeur et largeur maximales des requêtes
│           ├── utils/
│           │   ├── author-factory.ts     # getOrCreateAuthorByFullName()
│           │   ├── fold-text.ts          # foldText() : texte comparable (sans accents ni casse)
│           │   ├── authorizations.ts     # isOwnerOrAdmin()
│           │   ├── banner-visibility.ts  # isBannerVisibleTo() (audience d'une bannière)
│           │   ├── logger.ts             # Logger Pino unique (JSON en prod, pino-pretty en dev, muet en tests)
│           │   ├── password-policy.ts    # Règles de mot de passe partagées inscription/changement
│           │   ├── paris-date.ts         # parisToday(), parisYear(), parisYesterday(), addDays(), assertNotInFuture() : dates de lecture, défi et carnet à l'heure de Paris
│           │   ├── xp-keys.ts            # Clés de déduplication de l'XP (book, isbn13, author, helpfulVote, quoteLike, readingGoal, readingDay, readingStreak)
│           │   └── actionsXpMap.ts       # Table XP par action (BOOK_ADDED: 50, REVIEW_CREATED: 100, etc.)
│           ├── test/
│           │   └── factories.ts          # makeUser(), makeContext(), stubPersistence(), makeBook() (+ makeImportedBook(), makeCategory()) pour les tests Jest
│           └── scripts/
│               ├── create-admin.ts       # Seeding de l'utilisateur admin
│               └── seed-titles.ts        # Seeding des titres/badges de gamification
│
├── .github/workflows/ci.yml              # CI : lint, tests, build/typecheck sur test et main
├── docs/superpowers/
│   ├── specs/                            # Design specs (sidebar, recherche hybride, bannière, admin, etc.)
│   └── plans/                            # Plans d'implémentation
├── compose.yaml                          # Docker Compose (front, back, PostgreSQL 15)
└── pnpm-workspace.yaml                   # Workspace pnpm (app/frontend, app/backend)
```

## Key Patterns

### Styling

- **Tailwind CSS 4** via PostCSS (`@tailwindcss/postcss`)
- **Design tokens** dans `src/styles/tokens.css` (`@theme static`, toutes les variables émises car certaines sont lues en `var()` depuis du TS). Toute couleur d'interface passe par un token ; seules les illustrations (loaders, sceaux, couvertures factices, dégradés d'ornement) gardent des `hsl(...)` propres. Une valeur arbitraire qui vaut un token s'écrit avec le token (`bg-[hsl(43_59%_81%/0.45)]` → `bg-primary/45`).
- **Tokens d'état** (`info`, `success`, `warning`, `error`, `reward` pour l'or des récompenses) : tout ce qui informe (bannière, toast, badge, message de formulaire) les utilise. Cinq rôles par état : `<état>` (texte, icône, aplat, ≥ 4,5:1 sur `background` et `card`), `<état>-foreground` (texte sur l'aplat), `<état>-border`, `<état>-surface` (voile de l'effet verre : `linear-gradient(surface, surface), var(--color-card)`), `<état>-subtle` (fond de pastille). `destructive` reste l'aplat des boutons destructeurs ; un texte d'erreur s'écrit `text-error`, jamais `text-destructive` (3:1, illisible).
- **Statuts de lecture** : `status-<to-read|reading|read|paused|abandoned>` (+ `-border`, `-surface`, `-dot`), consommés par `constants/bookStatus.ts`.
- **Autres tokens** : `subtle-foreground` (légendes), `sunken` (creux sur carte, avec opacité), `scrim` (voile de modale), `ink` (pastille sur image, avec opacité), `hairline` (séparateur clair), `input-border` (bordure au repos des champs, selects et cases à cocher : 3:1 exigé par WCAG 1.4.11, à ne pas remplacer par `border`), `gold-muted` / `gold-bright`, `ember` (flamme des recommandations) ; ombres `shadow-{focus-halo,card-hover,modal,cover,lift,panel,glow-gold,glow-gold-soft}`, `inset-shadow-highlight` (se combine avec `shadow-*`), `text-shadow-legible`, anneau doré via `ring`/`inset-ring` + `ring-primary/N` ; tracking `tracking-{label,caps,spaced,ornament}` (0.14 / 0.2 / 0.26 / 0.32em) au lieu de `tracking-[…]`. Dégradés partagés en `@utility` (`cover-scrim`, `hero-halo`, `filet`, `grain`). Une nuance de gris ou d'or isolée s'obtient par opacité d'un token (`text-muted-foreground/80`), pas par un nouveau `hsl`.
- **Titres de page** (`h1`) : EB Garamond (`font-quote`, graisse normale ou `font-medium`), jamais Roboto 900. Roboto (`font-title`) reste aux intertitres (`h2`), chiffres et étiquettes ; seuls les chiffres embossés de `ErrorScreen` font exception.
- **Écrans tactiles** : variante `touch:` (`@media (hover: none)`, `utilities.css`), basée sur la capacité et non sur la largeur. Ce qu'un survol révèle (`group-hover:grid-rows-[1fr]`) est affiché d'office avec `touch:` ; une carte cliquable reçoit `pressFeedback` (`UI/cardShell.ts`, déjà inclus dans `interactiveCardShell`) : enfoncement et bordure dorée à l'appui. Un `:hover` écrit en CSS brut va sous `@media (hover: hover)`, sinon il reste collé après un tap.
- **Mouvement** : `stagger-in` sur le conteneur d'une liste de cartes (entrée en cascade, `motion.css`) ; transition couverture → fiche par View Transitions (`lib/coverTransition.ts` : nom posé au clic par `BookCard`, couverture transmise en état de navigation pour que `BookDetailsSkeleton` serve de cible). Tout est neutralisé sous `prefers-reduced-motion`.
- **Toasts** : `useToast` (Sonner, `richColors`) ; leur habillage vit dans `styles/toast.css`, pas dans des classes `!important` au site d'appel. Types `reward` (or des récompenses d'XP) et `normal` (sans couleur d'état) en plus des états.
- **Navigation mobile** : sous `md`, `Sidebar` rend `MobileNav`. Les pages (libellé, icône, aria-label, sous-titre) viennent de `data/navigation.ts`, partagé avec la sidebar : une page s'ajoute là. Ce qui flotte au-dessus de la barre d'onglets se décale avec les tokens `--spacing-tab-bar` / `--spacing-safe-bottom` (`bottom-tab-bar`, `pb-tab-bar`, `pb-safe-bottom`), jamais un `calc` arbitraire. Voile : `UI/Scrim` ; panneau ou modale maison : `useModalLock(open, onEscape)`.
- **Saisie rapide** : `UI/SheetDialog` = feuille du bas sous `md` (pouce à portée), modale centrée au-delà ; en-tête et pied fixes, corps qui défile.

### Accessibilité

- **Jamais d'attribut `title`** (ni au clavier ni au toucher, affiché tard et sans style). Texte coupé (`truncate`, `line-clamp-*`, `text-ellipsis`) : l'envelopper dans `UI/Tooltip/TruncatedTooltip`, qui n'ouvre sa bulle que si le texte est réellement coupé (mesure à l'ouverture, sur l'élément ou ses descendants tronqués ; `content` par défaut : le texte). Si un lien ou une carte contient le texte coupé, envelopper le lien : la bulle s'ouvre aussi au focus. Un texte long (critique, résumé) n'a pas de bulle mais un « Lire la suite ».
- **Bouton à icône** : `aria-label` (le nom) + `UI/Tooltip/Tooltip` (la bulle, plus courte si besoin). Une information visuelle (cadenas, rang de favori) a aussi un équivalent lu (`sr-only` ou `role="img"` + `aria-label`).
- **Tooltip** : Radix, un seul `TooltipProvider` (`main.tsx`). L'enfant est le déclencheur (pas de `div` autour) : un seul élément qui transmet sa ref. Pas sur un élément Radix qui pose son propre `data-state` (item de `Select`). `content` vide : la bulle ne s'ouvre pas, l'arbre ne change pas. Rien au toucher. Pour refuser une ouverture, `canOpen` (garde consultée au survol et au focus), jamais un `open` contrôlé : une ouverture refusée ainsi laisse le fournisseur sans délai pour les bulles suivantes. Délai commun (200 ms) posé par le fournisseur, pas de `delay` au cas par cas.
- **Modales** : toutes passent par `UI/DialogFrame` (directement, ou via `Modal` / `SheetDialog`), qui pose `useModalLock`, `role="dialog"`, `aria-modal`, le nom (`labelledBy` du titre, sinon `ariaLabel`) et `tabIndex={-1}`. Focus entré à l'ouverture, retenu par Tab, rendu au déclencheur ; seule la modale du dessus réagit à Échap ; le voile ferme au clic sur lui-même. Couches : modales `z-70`, bulles et listes déroulantes (portails) `z-80`, sinon elles passent sous le voile. Ne pas recréer de voile ni de panneau à la main.
- **Focus visible** : `focus:outline-none` ne s'écrit jamais seul, toujours avec son remplaçant (`focus-visible:ring-2 focus-visible:ring-ring`, ou `ring-primary/60`). Ce qu'un survol révèle (actions d'une carte, d'une ligne) se révèle aussi au focus (`group-focus-within:`), en plus de `touch:`.
- **Bouton ou lien** : une action est un `<button type="button">`, une navigation un lien ; jamais de `<a href="#">` (la pagination en avait). Une icône décorative porte `aria-hidden="true"`. Un bouton qui déplie porte `aria-expanded`. Formulaire de recherche : `role="search"` ; pas de `role="form"`.
- **Actions répétées** : dans un tableau ou une liste, chaque bouton nomme sa ligne (« Supprimer Dune », pas « Supprimer » vingt fois) : `rowName` de `admin/ui/DataTable`, `aria-label` avec le nom ailleurs.
- **Option désactivée qui s'explique** (bulle) : `aria-disabled`, pas `disabled`, qui retire l'élément du focus et des événements.
- **Cartes avec plusieurs liens** : `linkedCardShell` + `stretchedLink` sur le lien principal (pseudo-élément sur toute la carte), autres liens en `relative z-10`. Le contenu reste dans le flux (la coque est une colonne flex calée en bas), jamais dans un bloc `absolute` qui réduirait la zone cliquable à ce bloc ; couverture et voile passent dessous avec `cardLayer`. Jamais de `role="link"` sur un `div`, jamais de lien dans un lien. Navigation par code au clic : `isPlainClick(e)` d'abord, pour laisser Ctrl/Cmd+clic ouvrir un onglet.
- **Pages** : un `<h1>` et un `UI/PageTitle` (titre de l'onglet, seul endroit où s'écrit le format « Sujet | Nuit d'Encre », jamais de `<title>` à la main) par page ; « Aller au contenu » et le focus sur `<main id="contenu">` au changement de chemin (`sections/navigation/FocusMainOnNavigate`) sont posés par `App.tsx`.
- **Champs** : message relié par `aria-describedby={fieldMessageId(id)}` (`lib/fieldIds`, posé par `FieldShell`, `Input`, `Field` du profil). Pas de `aria-live` qui parle à chaque frappe.
- **Nom accessible** : il contient le texte visible (WCAG 2.5.3) ; pas d'`aria-label` qui change avec l'état d'un bouton à `aria-pressed`.
- **Lint** : `eslint-plugin-jsx-a11y` (strict). Une exception se justifie en commentaire au-dessus du `eslint-disable-next-line`.
- **`cn()`** depuis `@/lib/utils` (clsx + tailwind-merge) — utilisé dans chaque composant
- **CVA (class-variance-authority)** pour les variantes de composants UI (Button, inputs)
- **4 espaces** d'indentation — configuré dans Prettier (tabWidth: 4)

### Composants

- **Organisation par domaine** : `components/sections/<domaine>/` pour les composants fonctionnels
- **UI générique** : `components/UI/` pour les composants purement visuels réutilisables
- **Avatars de lecteurs** : toujours via `UI/ReaderAvatar/ReaderAvatar` (photo, sinon initiales de `lib/monogram`, en Garamond), qui pose l'anneau de verre de `UI/GlassAvatar` (teinté par la photo, épaisseur proportionnelle à la taille), sans bordure ajoutée par l'appelant. Taille et corps des initiales en `className`. Ton du repli (`ReaderAvatar.styles.ts`) : `gold` pour soi-même et les lecteurs suivis (profil, nav mobile, abonnements, `UserLink`), `deep` pour les autres (découverte, classement), `tinted` (teinte par compte, `hueFor`) en admin. `alt` seulement si aucun nom n'est affiché à côté. `spin="hover"` dans une liste : le reflet ne tourne qu'au survol de la ligne (`li`, `tr`) ou du lien.
- **Chargement** : une page qui affiche des données a son squelette (`UI/skeleton/`), en fallback de route (`withSkeleton` de `config/router.tsx`) comme pendant sa requête ; jamais de « Chargement… » en texte. Tout squelette a pour racine `SkeletonRegion` (nom lu par les lecteurs d'écran, apparition après 200 ms contre le clignotement ; `immediate` pour la cible d'une transition de vue) et se compose de `Skeleton` (fond `muted` et reflet doré, `@utility skeleton`), sans couleur ni `animate-pulse` à la main. Ce qui ne dépend d'aucune donnée (titre, recherche) reste réel : seule la zone qui attend s'esquisse, sur la même grille que la page (`shared/catalog` : `CATALOG_GRID`, `COVER_GRID`). `NocturneLoader` reste aux gardes de route, aux formulaires et aux écrans plein écran (bilan, vérification d'email).
- **Guards HOC** : `ProtectedRoute`, `PublicRoute`, `StaffRoute` dans `components/hoc/`
- **Aria labels** : générés via `buildBookAriaLabel()` et `buildAuthorAriaLabel()` depuis `@/lib/utils` ; règles d'ensemble dans « Accessibilité »

### Briques à réutiliser

Avant d'écrire un composant, un helper ou une chaîne de classes, chercher ici, puis dans `components/UI` et `components/sections/shared`, puis dans le code (`grep` sur les classes qu'on s'apprête à écrire). Ce qui existe s'utilise ou s'étend (prop, variante) ; ce qui se répète deux fois s'extrait. Toute nouvelle brique partagée s'ajoute à cette liste.

- **Nombres** (`lib/format`) : `formatNumber(n)`, `countOf(n, singulier, pluriel)` et `pluralOf` (mot accordé seul, quand le nombre s'affiche à part), jamais de `> 1 ? "s" : ""` ni de `toLocaleString("fr-FR")` à la main sur un nombre.
- **En-tête de page** : `shared/PageHeader` (surtitre, lien de retour avec `kickerTo`, `h1`, mot d'accueil, action en face ; `titleRef` pour y ramener le focus quand la page change d'étape sans changer d'adresse), `shared/Kicker` (surtitre à filet doré seul, aussi dans `SectionLead`).
- **Fichiers et listes déjà chargées** : `hooks/file/useFileDrop` (dépôt sur une zone), `hooks/pagination/usePagedList` + `UI/ListPager` (« 21 à 40 sur 312 » et pagination, hors URL).
- **Liens de connexion** (`lib/navigation`) : `loginHref(pathname)` et `registerHref(pathname)`, jamais `/connexion?redirect=…` à la main.
- **Chemins et noms** (`lib/utils`) : `bookPath(book)`, `authorPath(author)`, `authorFullName(author)`, `bookListPath(list)` (`lib/bookList`). Jamais de `` `/books/${id}-${slugify(…)}` `` à la main.
- **Dialogues** : `UI/SheetDialog` (saisie : feuille du bas sous `md`, modale au-delà) + `UI/SheetDialogActions` (pied : action seule sur mobile, « Annuler » + action en modale) ; `UI/Modal` (contenu libre) ; `UI/DialogFrame` (cadre unique de toute modale : voile, panneau, croix, focus ; `sheet` pour la feuille du bas, `closeButton={false}` si l'en-tête porte sa croix, `busy` pendant un envoi) ; `UI/ConfirmDialog`, **seule** confirmation (question en en-tête, boutons à parts égales, `tone` `danger` / `default`, `warning`, `confirmIcon` pour une action qui n'est pas une suppression).
- **Pied de modale à plusieurs boutons** : `UI/dialogActions` (empilés en pleine largeur sous `sm`, action principale en haut ; alignés à droite au-delà).
- **Bulles et titres** : `UI/Tooltip/Tooltip`, `UI/Tooltip/TruncatedTooltip`, `UI/PageTitle` (voir Accessibilité), `admin/ui/DataTable` (tableau dense ou cartes ; « voir » + « supprimer » par défaut, `actions` pour des actions propres à la ligne), `admin/ui/TruncatedCell` (texte libre d'une cellule de tableau admin : largeur maximale en `className`, coupé au-delà, bulle au survol ; sans borne, une cellule s'élargit à la longueur de son texte).
- **États** : `UI/EmptyStateCard` (vide ; `actions` pour ses boutons, `titleAs="h2"` si elle tient lieu de contenu), `UI/IconMedallion` (icône dorée cerclée), `UI/Banner/Banner` (information ; `quiet` quand son contenu se met à jour seul, sinon un lecteur d'écran relit chaque changement ; `completion` : récompense d'XP, surtitre « Récompense » ; `celebration` : rendez-vous ponctuel doré sans XP, comme le bilan de l'année ; surtitre surchargeable par `eyebrow`), `UI/Banner/LoadErrorBanner` (échec de chargement + « Réessayer »), `UI/StateNote` (seul encart d'état icône + message posé dans un contenu, quatre tons, icône surchargeable, `title` pour l'encart aéré : avertissement de `ConfirmDialog`, rayons privés du bilan, `auth/AuthNotice` des écrans de compte), `UI/skeleton/Skeleton` + `SkeletonRegion` (voir Composants, Chargement), `UI/skeleton/SectionSkeleton` (carte de section en chargement), `UI/loader/NocturneLoader`.
- **Typographie et blocs** : `UI/Eyebrow` (surtitre doré en petites capitales, déclencheur de bulle possible), `UI/Pill` (étiquette pilule, tons `deep` / `gold` / `muted` / `warning`), `book/detail/SectionLead` (filet + surtitre + titre de section de page détail), `UI/Card` (carte à liseré ; `glow` : halo au survol), `profile/ProfileUI` (`SectionHeading`), `shared/Notice` (`NoticeRow` : ligne libellé / valeur à poser dans une `<dl>`, `tone="serif"` pour une valeur en Garamond, `figure` pour un chiffre), `shared/Passage` (texte à filet doré : citation, mot), `shared/Ornament`, `shared/SectionHairline` (`as="h2"` quand il ouvre une section).
- **Divulgâchage** : `shared/spoiler/SpoilerText` (`HiddenPassage` : passage masqué dans un texte), `shared/spoiler/SpoilerBlock` (bloc entier flouté, pastille et bouton « Révéler » : citation mise en avant).
- **Modération** : `moderation/ReportButton` (drapeau « Signaler » d'un contenu, variantes `icon` / `framed` / `text`, absent sur son propre contenu, connexion pour un visiteur ; ouvre `ReportDialog`), `moderation/ModeratedNote` (encart « Masqué par la modération » vu par l'auteur, « Lever le masquage » pour l'équipe), `moderation/ReasonChoice` (motifs en radios de 44 px), `lib/report.ts` (motifs par cible, miroir de `isReasonAllowed` ; `isStaff`, libellés et liens de la file).
- **Boutons** : `UI/Button` (variantes CVA) ; taille `touch` (44 px, corps du texte : action de page) ; variante `outlineMuted` (contour neutre, action secondaire) ; variante et taille `link` (lien d'action doré souligné, 44 px de haut) ; taille `icon` (40 px), `iconLg` (44 px, bouton icône posé à côté d'un bouton `lg`).
- **Livres** : `book/BookCover` (image ou repli, remplit son cadre), `book/BookIdentity` (petite couverture + titre + auteur), `library/UI/StatusPill`, `book/SelectBookStatus`.
- **Filtres et compteurs** : `UI/Tabs` (`badge` : pastille de compteur d'un onglet `panel`), `UI/SegmentedTabs` (bascule), `UI/FilterSegments` (segments avec compteur et pastille), `UI/StatChip` (compteur d'en-tête), `library/UI/LibraryControlBar` (barre collante).
- **Formulaires** : `shared/fields/TextField` (compteur via `length`, masque de saisie via `mask`, ex. `maskFrenchDate` de `lib/dateInput`), `shared/fields/TextareaField`, `shared/fields/SwitchRow` (interrupteur + libellé + précision), `fieldVariants`.
- **Carrousels** : `shared/CardCarousel` (bandeau de cartes qui défile en largeur, case `w-44` par défaut), `UI/skeleton/CardCarouselSkeleton`, `shared/DiscoverySection` (section chargée à part : squelette, rien si vide, `LoadErrorBanner`, puis titre et carrousel).
- **Cartes** : `UI/cardShell` (`interactiveCardShell`, `pressFeedback` ; `linkedCardShell` + `stretchedLink` + `cardLayer` + `isPlainClick` pour une carte qui contient plusieurs liens), `hooks/userBook/useLibraryCardDialogs` (retrait et favoris des cartes de bibliothèque, grille comme liste).
- **Données front** : `hooks/book/useCatalogFilters` (page, recherche, catégorie, formats, langue du catalogue et de la bibliothèque), `useUserBookMutations().changeFinishedAt` (date « Lu le » avec toast d'erreur), `withSkeleton(squelette, page)` et `withLoader(concept, page)` dans `config/router.tsx` (page paresseuse derrière son squelette, ou son loader quand elle n'a pas de mise en page connue), `shared/CatalogPage` (en-tête des pages Livres et Auteurs, partagé avec leur squelette).
- **Défilement** : `hooks/scroll/useScrollFade(axis)` + utilitaire `scroll-fade` (vertical) ou `scroll-fade-x` (horizontal) : fondu sur le bord d'une zone qui défile, seulement du côté où du contenu est caché (sidebar, panneau des notifications, `CardCarousel`, frise des titres, tableau admin, `SegmentedTabs scrollable`). Toute zone qui défile en largeur le porte, `hooks/scroll/useScrollToHash` (défile jusqu'à une section `#ancre` une fois la fiche chargée : `#critiques`, `#citations`).
- **Complétion et XP** : `shared/CompletionBanner` (bandeau « fiche à compléter » qui nomme les `missingFields` du back), `hooks/gamification/useXpReward(type)` (montant d'XP lu dans la query publique `xpRewards`, jamais écrit en dur).
- **Back** : `batchCountBy(entity, column, ids)` (compteur de DataLoader par clé étrangère), `andWhereBookFilters` (`utils/book-filters.ts`), classes d'input de base pour les champs communs à la création et à la modification (`QuoteFieldsInput`, `SiteBannerFieldsInput`).

**Avant d'annoncer une tâche finie** : relire le diff pour la réutilisation (skill `/simplify`) et lancer `pnpm dup:check`. Le seuil de `.jscpd.json` est le taux de copie actuel : ne le relever jamais, le baisser après un nettoyage.

### State Management

- **Auth globale** : React Context (`AuthContext` + `AuthProvider`) — seul état global de l'application
- **État UI local** : `useState` / `useReducer` dans les composants
- **Cache serveur** : Apollo Client en mode hybride — `cache-and-network` (watchQuery) / `cache-first` (query) par défaut ; les vues à fraîcheur critique (whoami, bannières, favoris) conservent un `fetchPolicy: "network-only"` explicite dans leur hook
- **Persistance locale** : `useLocalStorage` pour l'état de la sidebar (collapsé/déployé)
- **Pattern hooks** : la logique de fetch est encapsulée dans des custom hooks par domaine (ex : `useBookData`, `useUserBooksData`)

### Routing

- **React Router v7** avec `createBrowserRouter`
- **Lazy loading** sur toutes les pages sauf `Books` (page d'accueil) — via `lazy()` + `<Suspense>`
- **Guards de route** : wrapping HOC dans la définition de route (`<ProtectedRoute>`, `<StaffRoute>`)
- **Slugs** : les livres et auteurs utilisent `/books/:slug` et `/authors/:slug` générés via `slugify()`
- **Route catch-all** : `path: "*"` lance une `Response` 404 vers `<ErrorElement>`
- **Comptes** : `/mot-de-passe-oublie` (`PublicRoute`), `/reinitialiser-mot-de-passe?token=…` et `/verifier-email?token=…` (sans garde : liens reçus par email, `pages/account/`)
- **Profil** : `/profil` (connecté, profil propre) et `/profil/:id` (public, lecture seule)
- **Classement** : `/classement` (connecté), à côté du Fil dans la barre latérale
- **Notifications** : `/notifications` (connecté) ; la cloche de la sidebar ouvre un panneau, celle de l'en-tête mobile mène à la page
- **Listes** : `/listes/:slug` (`<uuid>-<slug>`, sans garde : publique pour tous, privée pour son seul propriétaire, NOT_FOUND sinon) ; vue Listes de la bibliothèque : `/library?vue=listes` (`LIBRARY_LISTS_PATH`), filtre des livres par liste : `?liste=<id>` (`BOOK_LIST_PARAM`)
- **Import Goodreads** : `/library/import` (connecté, `LIBRARY_IMPORT_PATH`) : choix, aperçu, suivi et rapport à la même adresse
- **Carnet d'un lecteur** : `/profil/:id/carnet/:userBookId` (connecté, lecture seule, lien « Lire dans son carnet » du fil) ; son propre carnet redirige vers la fiche livre (bloc « Ma lecture »)
- **Bilan de l'année** : `/profil/:id/bilan/:year` (sans garde : c'est le lien partagé, l'API applique `canViewLibrary`) et `/bilan` (connecté, redirige vers son bilan de la dernière année ouverte)
- **Livre preview** : `/books/preview/:isbn13` pour les livres importés non encore enregistrés

### API & Data Fetching

- **GraphQL via Apollo Client** (`@apollo/client`) — pas d'Axios, pas de REST
- **Endpoint unique** : `/api` proxifié vers le backend Docker (configuré dans `vite.config.ts`)
- **Credentials** : `credentials: "include"` pour les cookies HTTP-only
- **Queries** : politique hybride par défaut — `cache-and-network` (watchQuery) / `cache-first` (query) ; vues critiques (auth, bannières, favoris) avec `fetchPolicy: "network-only"` explicite
- **Mutations** : refetch manuel ou mise à jour du cache Apollo après mutation
- **FieldResolvers** backend : `averageRating`, `reviewCount`, `hasUserReviewed`, `isInLibrary`, `myReview`, `myUserBook` (entrée de bibliothèque du lecteur : statut et date, pour la fiche livre), `isIncomplete` (fiche importée à compléter) calculés côté serveur dans `BooksResolver`
- **Recherche hybride** : deux queries lancées en parallèle par `useBookSearch` : `searchBooks(query, page)` (BDD, pages de 24 triées par pertinence, « Voir plus » fusionné par la typePolicy de `config/client.tsx` via `lib/bookSearch.ts`) et `searchExternalBooks(query)` (**toujours** Google Books + Open Library, livres déjà en base écartés ; `services/books/external-book-search.ts` : cache 30 min par requête normalisée, budgets `externalBookSearch` par IP et `externalBookSearchGlobal`, dédoublonnage par ISBN et par œuvre ; un ISBN complet part en recherche exacte vers chaque catalogue, `isbnAwareSource`). Toute recherche texte (`searchBooks`, `books`, `authors`) passe par `andWhereSearchMatches` (`utils/search-terms.ts`) : un ISBN complet (10 ou 13, converti en 13) ne cherche que la colonne ISBN, jamais un nombre partiel (« 979 » remontait tout le seed) ; sinon un mot = une condition (« Victor Hugo » trouve prénom + nom), à l'identique ou, dès 4 lettres, à une faute près (`word_similarity` de pg_trgm sur `immutable_unaccent(lower(…))`, seuil `fuzzyThreshold` : 0,6 pour 4-5 lettres, 0,5 dès 6, migration `1792000000000`) ; jokers `%`/`_` échappés. Open Library regroupe les éditions d'une œuvre : `normalizeOpenLibraryWork` retient une édition francophone (ISBN 978-2 / 979-10, `utils/isbn.ts`) et n'annonce une langue que si elle est sûre ; les résultats français passent en tête de la fusion. Une liste paginée a un `ORDER BY` total (id en dernier), sinon la pagination est instable

### Formulaires

- **React Hook Form** (`useForm`, `register`, `handleSubmit`, `formState`) pour tous les formulaires
- **Validation** : côté frontend (règles RHF) + côté backend (`class-validator` + TypeGraphQL)
- **Champs** : `<Input>` et `<Textarea>` (`components/UI/form/`) portent l'habillage atelier par défaut via `fieldVariants` (`UI/form/field.styles.ts`, CVA `kind` : input / textarea / inline, `state` : default / error / success). Ne pas recopier de classes de bordure ou de focus chez l'appelant : passer `state` (ou `errorMessage`, qui implique `error`). Pour un `<input>`/`<textarea>` natif, `cn(fieldVariants({...}), …)`. Selects : `selectTriggerClass`, erreur posée par `TypeSelect`.
- **Bornes** : chaque champ reprend la borne de l'InputType backend (`maxLength`, `max`) dans ses `rules` ; `TextField` en déduit la limite de saisie (attribut `maxLength`, ou nombre de chiffres de `max` pour un `type="number"`). Les zones de texte gardent leur compteur, qui laisse dépasser puis signale. Une borne ajoutée côté back s'ajoute côté front.
- **Erreur** : bordure et halo rouges + message sous le champ (`FieldShell`, `Field` du profil) ; le texte saisi garde sa couleur.
- **Succès** : réservé aux vérifications que l'utilisateur ne peut pas faire seul (confirmation de mot de passe, clé ISBN-13 via `lib/isbn.ts`, URL complète via `lib/url.ts`) et aux champs corrigés après une erreur (`hooks/form/useRecovered`, automatique dans `TextField`/`TextareaField`). `success` : `true` pour la bordure seule, une chaîne pour un message. Jamais à la connexion (ne pas confirmer qu'un compte existe) ni sur un champ libre.

### Authentification

- **JWT en cookie HTTP-only** — stocké côté backend, jamais exposé au JS frontend
- **`WHOAMI` query** : appelée au mount de `AuthProvider` pour hydrater le contexte utilisateur
- **Utilisateur courant** : une seule source, `context.getUser()` (résolution du cookie JWT mémoïsée pour la requête, `utils/current-user.ts`). Dans un resolver : `requireUser(context)` (401 si visiteur) ou `getCurrentUser(context)` (null pour un visiteur, queries publiques). Ne jamais appeler `whoami()` directement. `customAuthChecker` (`@Authorized()`) lit le même `getUser()` et lève `AuthenticationError` sans session. Une session lue met à jour `User.lastSeenAt` (au plus une fois par jour, échec sans effet sur la requête) et annule un préavis d'inactivité.
- **Rétention RGPD** : tâche quotidienne (`rgpd/retention-scheduler.ts`, lancée par `server.ts`, premier passage 5 min après le boot) : actions de `user_actions` de plus de 13 mois supprimées ; imports de bibliothèque supprimés 30 jours après leur fin (`purgeFinishedImports`) ; compte sans visite depuis 3 ans prévenu par email 30 jours avant (`inactivityNoticeSentAt`), puis effacé par `eraseUserAccount`. Jamais d'effacement sans préavis envoyé, jamais l'admin, 50 comptes par passage (quota Brevo). Règles pures et testées dans `rgpd/retention-policy.ts`. `xp_grant` vit autant que le compte : exporté (`recompensesXp`) ; `eraseUserAccount` y retire aussi les clés `…:voter:<id>` / `…:liker:<id>` du compte effacé chez les autres. Une nouvelle clé d'XP qui contient l'id d'un autre lecteur doit être ajoutée à ce nettoyage.
- **Visibilité des données** : règles centralisées dans `utils/visibility.ts`. L'activité est publique (fil des abonnements, fil global, activité d'un profil ; filtre par famille d'action en SQL via `category`, classement unique `services/feed/activity-category.ts`, servi en `category` sur `FeedEntry` et `UserActions` : le front n'en garde aucune copie, `describeAction` ne donne que le libellé), sauf les actions de bibliothèque (`LIBRARY_ACTION_TYPES` : `BOOK_ADDED_TO_LIBRARY`, `BOOK_FINISHED`, `READING_GOAL_REACHED`, `READING_STREAK`, `READING_NOTE_SHARED`) d'un compte dont `User.isLibraryPublic` est faux (privé par défaut) : `onlyVisibleActions(qb, viewer, …)` les retire à la lecture. La bibliothèque d'un autre se lit via `userBooks(userId)` / `userBookStatusCounts(userId)` / `userBook(id)`, autorisée par `canViewLibrary` (propriétaire, admin, ou partage actif ; 403 sinon). Les actions de `SILENT_ACTION_TYPES` (`READING_DAY`, simple journal d'XP) ne sont jamais affichées, pas même à l'admin (qui reste exempté de la seule confidentialité de bibliothèque). La note d'une session de lecture est privée : `canViewSessionNote(viewer, owner, session)` la montre au propriétaire et à l'admin, et à un tiers seulement si la session est partagée (`isShared`) **et** la bibliothèque visible (`canViewLibrary`) ; l'action `READING_NOTE_SHARED` du fil ne porte jamais le texte. Les favoris restent publics. Une citation (`Quote`) est publique par défaut, **indépendamment** de `isLibraryPublic` (comme une critique) ; « pour moi seul » (`isPrivate`) la réserve à son auteur et à l'admin : `canViewQuote` pour un élément, `quoteVisibility(viewer, alias)` pour une liste (à poser en `andWhere`, jamais avant un `.where()` qui l'effacerait). Aucune relation d'entité n'est exposée en `@Field` par défaut : exposer une donnée d'un autre utilisateur passe par un FieldResolver ou une query qui applique ces règles.
- **Notifications** : aucune table. `notifications` / `unreadNotificationCount` lisent leurs sources (abonnés, commentaires sur mes critiques, votes utiles et likes groupés par cible, issue de mes signalements lue sur `report`, masquage de mes contenus lu sur leur `moderatedAt`) sans mes propres actions ni les contenus masqués des autres ; seule `User.notificationsSeenAt` est stockée (`markNotificationsSeen(seenAt)` reçoit la notification la plus récente affichée, ne recule jamais, jamais dans le futur). Votants et likeurs restent anonymes, même pour le propriétaire (`actor` null) ; le texte d'une citation spoiler n'est jamais envoyé. Un nouvel événement notifié = une source de plus dans `services/notifications/`, jamais une écriture dans les resolvers existants.
- **Rôles** : `@Authorized()` = toute session (user, moderator, admin) ; `@Authorized(Roles.Admin)` = admin ; `@Authorized(Roles.Admin, Roles.Moderator)` + `requireStaff` = équipe de modération (file, décisions). Ne pas écrire `@Authorized(Roles.User, Roles.Admin)`, qui exclut les modérateurs.
- **Erreurs** : les resolvers lèvent des `AppError(message, statusCode)` sans `try/catch` d'enrobage ; `middlewares/format-error.ts` déduit `extensions.code` du statut (`NOT_FOUND`, `FORBIDDEN`, `UNAUTHENTICATED`, `BAD_USER_INPUT`, `CONFLICT`, `TOO_MANY_REQUESTS`), n'envoie jamais `additionalInfo`, traite un UUID mal formé (22P02) en `NOT_FOUND` et masque toute autre erreur en prod. Côté front, détecter par code (`lib/graphqlErrors.ts` : `isNotFoundError`, `hasGraphQLErrorCode`) plutôt que par message ; les toasts de `utils/graphql-error.ts` matchent encore des messages, à ne pas renommer à la légère.
- **Sessions révocables** : le JWT porte `v` = `User.tokenVersion` (non exposé), comparé par `whoami`. Incrémenter `tokenVersion` révoque toutes les sessions ; `changePassword` et `logoutOtherSessions` le font par `revokeOtherSessions`, qui réémet le cookie de la session en cours. Un jeton sans `v` vaut 0.
- **Limites de requête** : `middlewares/query-limits.ts` (`QUERY_LIMITS` : 8 niveaux, 400 champs, alias et fragments compris) branché en `validationRules`. Une nouvelle requête front plus profonde que 8 niveaux sera refusée : ajuster la limite plutôt que la contourner.
- **Valeurs fermées** (format, famille d'action, champ à compléter) : enum GraphQL (`registerEnumType`, objet dérivé de la liste `as const` qui fait foi), jamais un `String` vérifié à la main : l'API refuse seule une valeur inconnue.
- **Validation des entrées** : helpers dans `graphql/helpers/validation.ts` — `SkipIfEmpty()` pour un champ optionnel où `""` vaut « non renseigné » (ne pas écrire de `ValidateIf` à la main), `EXTERNAL_URL_OPTIONS` pour tout `@IsUrl` rendu en `href` (http(s) obligatoire), `isInternalPath`. ISBN-13 : `utils/isbn.ts` (`normalizeIsbn13`, `ISBN13_PATTERN`) avant tout appel externe ou enregistrement. Toute chaîne d'input ou d'argument a une longueur maximale.
- **Vérification d'email** : `User.emailVerifiedAt` (non exposé). La connexion par mot de passe est refusée sans lui (403, code `EMAIL_NOT_VERIFIED`, levé après le contrôle du mot de passe et laissé passer par le `catch` de `login`). Liens envoyés par `services/account-email-service.ts` : jetons `EmailToken` à usage unique, stockés en SHA-256, un seul valide par usage (vérification 24 h, mot de passe oublié 60 min), un envoi par minute et par compte, mutations publiques `resendVerificationEmail` / `requestPasswordReset` (toujours `true`, envoi en arrière-plan : rien ne révèle qu'un compte existe), `verifyEmail` / `resetPassword` (code `INVALID_TOKEN`). Une réinitialisation incrémente `tokenVersion` et vérifie l'adresse. Envoi par `services/mail/` (`BrevoMailSender`, `ConsoleMailSender` en dev sans clé). Adresses jetables refusées à l'inscription (`utils/disposable-email.ts`, liste `mailchecker`). Un code propre au front passe par `new AppError(…).withCode("…")`.
- **Google OAuth** : `@react-oauth/google` intégré (nécessite configuration `VITE_GOOGLE_CLIENT_ID` si activé)
- **Rattachement Google** : un compte local de même email est rattaché ; s'il n'était pas vérifié, son mot de passe est effacé et `tokenVersion` incrémenté (un tiers a pu le créer avec l'adresse d'un autre). Comptes Google, admin (`createAdmin`) et comptes du seed sont vérifiés d'office (`register(..., emailVerified = true)`).
- **Logout** : mutation GraphQL `LOGOUT` + `setUser(null)` + `refetch()` du WHOAMI

### Gamification

- **XP par action** (défini dans `actionsXpMap.ts`) :
    - Livre ajouté : 50 XP | Auteur ajouté : 30 XP
    - Livre terminé : 70 XP | Critique rédigée : 100 XP (+50 si détaillée)
    - Livre importé : 30 XP | Complété (livre/auteur) : 50 XP
    - Jour de lecture : 5 XP (une session datée d'aujourd'hui ou d'hier, une fois par jour) | Série de 7 jours consécutifs : 50 XP
    - Défi de lecture atteint : 10 XP par livre visé, plafonné à 500 (montant variable passé en `xp` à `grantXpService`, une fois par année)
    - Citation relevée : 20 XP, une fois par livre (`QUOTE_ADDED`) | Like reçu sur une citation : 5 XP, une fois par lecteur (`QUOTE_LIKE_RECEIVED`). Les deux sont silencieuses (`SILENT_ACTION_TYPES`).
- **Niveaux** : calculés depuis le total XP via `user-xp-service.ts`, plafonnés à `MAX_LEVEL` (10, dernier titre) : au-delà, l'XP s'accumule dans `User.xp` et compte pour le classement. Le front lit `User.xpForNextLevel` (null au maximum) et la query publique `titleLadder`, jamais une copie des titres ni du barème. `User.xp` est l'XP **du niveau en cours** ; l'XP cumulée se déduit par `totalXp(level, xp)` (`grind/total-xp.ts`, `TOTAL_XP_SQL` en SQL)
- **Titres/Badges** : seedés en BDD via `seed-titles.ts`, débloqués selon le niveau
- **Défi de lecture annuel** (`ReadingGoal`, un par lecteur et par année de Paris) : la progression compte les `UserBook` dont `finishedAt` tombe dans l'année, **sans condition de statut** (une relecture en cours ne retire pas du défi la lecture terminée), calculée à la lecture. Tout passage en « Lu » (ajout ou changement de statut) sans date fournie pose `finishedAt` au jour (Paris) ; le champ « Lu le » (bibliothèque, fiche livre) corrige la date d'une lecture ancienne. `checkReadingGoal` est appelé après chaque passage en lu ou datation. Visible des autres comme la bibliothèque (`canViewLibrary`) ; `READING_GOAL_REACHED` est une action de bibliothèque.
- **Dates de lecture** : `startedAt` / `finishedAt` sont des colonnes `date`, exposées en `String` `YYYY-MM-DD` (TypeORM les lit en chaîne, que le scalaire `DateTimeISO` refuserait). Pas de date de fin dans le futur.
- **Carnet de lecture** (`ReadingSession`, migration `1791000000000`) : une session = page atteinte, jour (`readOn`, `YYYY-MM-DD`, pas dans le futur), note facultative (2000 caractères) et `isShared` (partage note par note, sans effet si la bibliothèque n'est pas partagée). `UserBook.readingNumber` numérote les lectures ; la page en cours est celle de la dernière session de la lecture courante (`currentPage`, `noteCount` : FieldResolvers par DataLoader, `noteCount` réservé au propriétaire). Relecture : quand le livre quitte `READ` pour `READING` / `TO_READ`, `readingNumber + 1` (`startedAt` = jour pour `READING`, `null` pour `TO_READ`, `finishedAt` conservé) ; `READ` vers `PAUSED` / `ABANDONED`, ou vers n'importe quel statut quand `finishedAt` est le jour même (« lu » coché par erreur), est une correction (`finishedAt = null`, numéro et `startedAt` inchangés). Une session sur un livre non `READ` ne change jamais le numéro (`services/reading/reading-cycle.ts`). Les notes des anciennes lectures restent. Retirer le livre de la bibliothèque supprime ses sessions (cascade) et les actions `READING_NOTE_SHARED` associées. XP : `READING_DAY` (5) et `READING_STREAK` (50, 7 jours consécutifs) seulement si `readOn` est aujourd'hui ou hier (Paris), contre l'antidatage ; `READING_NOTE_SHARED` vaut 0 XP et ne porte jamais le texte. Export RGPD : `carnetDeLecture`. `addReadingSession` / `updateReadingSession` renvoient `reward { xp, streakDays }` (champ non persisté, null en lecture) pour le toast de retour ; l'action `READING_NOTE_SHARED` porte `userBookId` (lien vers le carnet). Front : `components/sections/reading/`, logique pure dans `lib/readingSession.ts`.
- **Citations** (`Quote`, `QuoteLike`, migration `1793000000000`) : texte 1 à 1 000 caractères (trimé dans le resolver), page facultative bornée par `pageCount` s'il est connu, `isPrivate`, `hasSpoiler` (citation entière floutée). Rattachée au livre et à l'auteur, pas à une séance. Like : un par lecteur, refusé sur sa propre citation (403) et sur une citation invisible (404) ; passer en privé supprime les likes. Fil : action `QUOTE_SHARED` (0 XP, texte en `metadata`) synchronisée par `syncQuoteSharedAction`, supprimée avec la citation, au passage en privé et à la suppression du livre (`removeBookQuoteActions`). `addQuote` renvoie `xpGained` (non persisté) pour le toast. Effacement RGPD : likes et citations privées supprimés, publiques anonymisées. Front : `components/sections/quote/`, saisie aussi depuis `ReadingSessionDialog` (ouverte par-dessus la séance, page préremplie) ; « Voir plus » agrandit la limite (plafond 100) au lieu de paginer.
- **Listes de lecture** (`BookList`, `BookListItem`, migration `1794000000000`) : nom 1 à 80 caractères (trimé), description 500, `isPrivate` (« pour moi seul », **par défaut**), 50 listes par lecteur, 200 livres par liste, un livre une fois par liste, `position` 0…n-1 sans trou (`compactBookListPositions` après tout retrait, suppression de livre du catalogue comprise), mot facultatif de 280 caractères par livre. Une liste contient n'importe quel livre du catalogue, qu'il soit ou non dans les rayons ; chaque livre affiche le statut **du lecteur qui regarde** (`myUserBook`). Visibilité : `canViewBookList` / `bookListVisibility` (indépendante de `isLibraryPublic`) ; une liste invisible renvoie NOT_FOUND, y compris via le filtre `userBooks(filters.listId)`. Vitrine de la fiche livre (`bookListsForBook`) : listes publiques d'au moins 2 livres, 6 au plus, même pour l'admin. `setBookInLists(bookId, listIds)` fixe en une transaction l'appartenance du livre à **toutes** mes listes (une liste d'autrui annule l'appel, 404) ; `reorderBookList` reçoit l'ordre **complet** (sinon 400 : le front recharge) : le propriétaire charge donc sa liste entière (`bookListItems` jusqu'à 200), les autres par 24. Fil : `BOOK_LIST_SHARED` (0 XP, nom, nombre de livres et trois premiers titres en `metadata`) n'existe que tant que la liste est publique **et** compte au moins 3 livres (`syncBookListPublication` après chaque changement) ; `BOOK_LIST_PUBLISHED` (20 XP, silencieuse, clé `firstPublicList`) une seule fois par lecteur. Effacement RGPD : listes supprimées ; export : `listes`. Front : `components/sections/bookList/`, logique pure dans `lib/bookList.ts`.
- **Bilan de l'année** (query publique `yearInReview(userId, year)`, aucune table) : visible comme la bibliothèque (`canViewLibrary`, FORBIDDEN sinon) ; une année n'ouvre qu'à partir du 1er décembre (Paris), NOT_FOUND avant (`isReviewYearOpen`, miroir front `lib/yearInReview.ts`), mise en avant sur le profil en décembre et janvier (`featuredReviewYear`). Livres de l'année = `finishedAt` dans l'année (règle du défi), pages = somme des `pageCount`, jours et série = dates des sessions du carnet (jamais une note), citations et listes filtrées par `quoteVisibility` / `bookListVisibility`. Pas d'XP de l'année (journal purgé). Front : diapositives sautées quand leur donnée manque (`buildSlides`), sans défilement automatique ; image du récapitulatif dessinée en canvas (`drawSummaryImage`), pas `html-to-image` que la CSP `connect-src` bloquerait.
- **Import de bibliothèque** (Goodreads, `LibraryImport` / `LibraryImportRow`, migration `1805000000000`) : le navigateur lit le CSV, `importLibrary` reçoit 2 000 livres au plus, revalidés ; un import en cours et 3 par jour par lecteur. Livres déjà au catalogue ajoutés aussitôt (ISBN, sinon titre et auteur identiques à `workKey` près, jamais par ressemblance), les autres restent `PENDING` pour la boucle de fond (`library-import-worker.ts`, file en base, reprise au redémarrage) : Open Library par lots de 20 ISBN, puis par titre et auteur, enfin Google Books si une clé est posée. Une panne ou un quota épuisé lève `CatalogueUnavailableError` et laisse la ligne en attente (jamais « introuvable ») ; après 3 jours, le reste est déclaré introuvable. La fiche créée garde titre, auteur et ISBN du fichier. Règles pures dans `services/libraryImport/import-plan.ts` : rien d'existant n'est modifié, un livre lu sans date reste sans date, une note reprise est datée de la lecture ou de l'ajout chez Goodreads (sinon elle compterait comme critique de l'année dans le bilan). XP : forfait `LIBRARY_IMPORTED` (100, silencieux, une fois par lecteur, clé `libraryImport`) à la clôture ; les clés d'ajout, de lecture et de critique sont écrites dans `xp_grant` sans XP, pour que retirer puis rajouter ne rapporte rien. `myLatestLibraryImport` ne prend pas d'id : on ne lit que le sien. `xpGranted` retient si le forfait est tombé avec cet import (le journal est purgé) ; `isPaused` dit qu'aucun catalogue n'a répondu depuis 5 minutes (`lastProgressAt`, migration `1806000000000`, règle `isImportPaused`) ; `isLibraryImportRewardDue` dit si le forfait reste à gagner (lu dans `xp_grant`, jamais déduit de l'absence d'import, purgé après 30 jours). Front : `useLibraryImport` suit l'import toutes les 5 s, 30 s en pause (page et rayons, pas la vue Listes), garde les derniers chiffres reçus pendant une panne et recharge les rayons affichés quand des livres arrivent (`refreshLibrary`).
- **Traçabilité** : entité `UserActions` — log de chaque action XP avec timestamp
- **XP une seule fois par cible** : `grantXpService(user, type, { xpKey, … })` n'accorde rien si le triplet `(user, type, xpKey)` existe déjà en `xp_grant` (entité `XpGrant`, index unique, migration `1796000000000` ; la clé vivait avant dans `user_actions`, purgé après 13 mois). Le journal (`UserActions`) ne porte plus la clé : ne jamais lire une règle durable dans le journal. La déduplication est **par cible, pas globale** : recommander le livre A, retirer puis remettre la recommandation ne redonne pas d'XP, mais recommander le livre B en donne. Le service renvoie un booléen (`true` = XP accordée).
    - Clés construites via `utils/xp-keys.ts` — `book(bookId)` (ajout en bibliothèque, livre terminé, critique + bonus détaillé, recommandation, complétion de fiche), `isbn13(isbn)` (livre créé ou importé), `author(authorId)` (complétion de fiche auteur), `helpfulVote(reviewId, voterId)` (vote utile : l'XP va à l'auteur de la critique, une fois par votant), `quoteLike(quoteId, likerId)` (même principe pour les likes de citations), `readingDay(YYYY-MM-DD)` et `readingStreak(YYYY-MM-DD)` (jour de lecture et série, clés par date de Paris, pas par session : supprimer puis ressaisir une session ne redonne rien).
    - Toujours dériver la clé d'un identifiant **stable** (le livre, l'ISBN, l'auteur), jamais de l'id d'une entité supprimable et recréable (`UserBook`, `BookReview`, `BookRecommendation`, `BookReviewVote`) — sinon annuler puis refaire l'action redonne de l'XP.
    - `targetId` et `metadata` gardent leur rôle d'affichage (fil d'activité, liens `feedTargetHref`) et sont indépendants de `xpKey`.
    - Les actions antérieures à la migration `1785000000000` n'avaient pas de clé et ne dédupliquent rien : chaque cible déjà récompensée peut rapporter une dernière fois.

## Checklist : nouvel endpoint (resolver, query, mutation)

Chaque point renvoie à une primitive existante : l'utiliser plutôt que recoder la règle localement.

1. **Accès** : `@Authorized()` (toute session) ou `@Authorized(Roles.Admin)`. Sans décorateur uniquement si toutes les données renvoyées sont publiques.
2. **Utilisateur** : `requireUser(context)` ou `getCurrentUser(context)` (`utils/current-user.ts`). Jamais `whoami()` ni lecture directe du cookie.
3. **Propriété** : filtrer sur le propriétaire dans le `where` (`user: { id: user.id }`), un élément d'autrui renvoie alors NOT_FOUND. `isOwnerOrAdmin` seulement si l'admin doit pouvoir agir (voir `updateBook`).
4. **Visibilité** : toute donnée d'un autre utilisateur passe par `utils/visibility.ts` (étendre ce fichier, pas de règle ad hoc).
5. **Exposition** : pas de `@Field` sur une relation ni sur un champ privé (`hashedPassword`, `googleId`, `tokenVersion`, `xpKey`, `email` hors FieldResolver). Exposer via un FieldResolver qui applique la visibilité.
6. **Entrées** : InputType class-validator. Toute chaîne bornée (`Length` / `MaxLength`), optionnel vide → `SkipIfEmpty()`, URL → `@IsUrl(EXTERNAL_URL_OPTIONS)`, ISBN → `normalizeIsbn13`, enum → `@IsEnum`, id → `ID`.
7. **Listes** : étendre `PaginationInput` (ou `clampPagination` pour des arguments séparés). Aucune liste publique non bornée ; un besoin admin « tout charger » a sa propre query `admin*` ; une liste admin qui grandit avec les lecteurs est paginée (`adminUsers`, front : `hooks/admin/useAdminPage`).
8. **Coût** : appel externe, service payant ou action facile à spammer → `enforceRateLimit` (ou `tryRateLimit` pour dégrader) avec une règle dans `RATE_LIMIT_RULES`.
9. **Erreurs** : `throw new AppError(message, statut)`, sans `try/catch` d'enrobage ni détail technique dans le message. Le statut donne le code reçu par le front.
10. **XP** : `grantXpService` avec une clé stable de `utils/xp-keys.ts`.
11. **Schéma** : toute colonne passe par une migration (`synchronize: false`). Donnée personnelle → l'ajouter à l'export (`rgpd/export-service.ts`) et vérifier l'effacement (`rgpd/erasure-service.ts`). Ce qui doit durer (compteur, déduplication) ne se déduit jamais de `user_actions`, purgé après 13 mois (`rgpd/retention-service.ts`).
12. **Tests** : un test d'autorisation par mutation sensible (visiteur, non-propriétaire, admin), avec `src/test/factories.ts`.
13. **Front** : erreurs détectées par code (`lib/graphqlErrors.ts`, règles de `utils/graphql-error.ts`) ; requête de 8 niveaux au plus (`QUERY_LIMITS`) ; toute nouvelle origine externe ajoutée à la CSP nginx.

## Convention de tests

Un test existe pour attraper un bug plausible, pas pour augmenter la couverture. Aucun test n'est écrit par réflexe.

**Critère d'entrée** : n'écrire un test que si au moins une condition est vraie.

1. **L'erreur coûte cher** : fuite de données, élévation de droits, XP accordée deux fois, effacement RGPD incomplet, session non révoquée.
2. **L'erreur serait silencieuse** : rien ne casse à l'écran (filtre propriétaire absent du `where`, borne décalée de un, fuseau horaire).
3. **La logique est non triviale** : branches, calculs, bornes, dates, mappings avec cas limites.
4. **C'est une régression déjà vécue** : un bug corrigé reçoit le test qui l'aurait attrapé.

**Test décisif** : si l'on casse le code de façon réaliste (inverser une condition, retirer un filtre, décaler une borne), le test doit échouer. Sinon il ne sert à rien et ne doit pas être écrit.

**Méthode : TDD.** Tout code qui remplit le critère d'entrée s'écrit test d'abord.

1. **Rouge** : écrire le test à partir de la règle métier attendue (pas du code existant), le lancer et le voir échouer **pour la bonne raison** : une assertion fausse, pas une erreur d'import, de syntaxe ou de type.
2. **Vert** : écrire le code minimal qui le fait passer.
3. **Refactor** : nettoyer en gardant tous les tests verts.

Un bug se corrige de la même façon : d'abord le test qui le reproduit (rouge), ensuite le correctif.

**Le test est la spécification, c'est le code qui s'adapte.** Quand un test échoue, on corrige le code. Il est interdit, pour faire passer un test :

- de changer une assertion ou une valeur attendue ;
- de supprimer un test, de le désactiver (`.skip`, `xit`, `.todo`) ou d'en isoler d'autres (`.only`) ;
- de l'affaiblir (assertion plus lâche comme `toBeTruthy()` au lieu de la valeur, `try/catch` qui avale l'échec, mock qui court-circuite le code testé).

Un test existant ne se modifie que dans deux cas : la règle métier a changé à la demande de l'utilisateur, ou le test est lui-même faux (mauvaise prémisse, mauvaise donnée). Dans les deux cas, s'arrêter, expliquer à l'utilisateur pourquoi le test doit changer et attendre son accord. Jamais en silence, jamais pour débloquer une implémentation.

**Interdits** :

- Tester un libellé, un texte d'UI, une classe CSS, un snapshot de rendu.
- Tester qu'une constante vaut sa valeur (`expect(XP_MAP.BOOK_ADDED).toBe(50)`) : cela duplique le code au lieu de le vérifier.
- Tester le framework ou une bibliothèque (TypeORM sauvegarde, React rend, class-validator valide un `@IsEmail`).
- Tester un getter, un passe-plat, un composant sans logique.
- Recopier l'implémentation en mocks (« `save` a été appelé avec… ») sans vérifier un résultat observable.
- Multiplier les cas qui empruntent la même branche.

**Justification obligatoire** : chaque `describe` commence par une ligne qui nomme le risque couvert. Sans risque nommable, pas de test.

```ts
// Risque : un non-propriétaire modifie la critique d'un autre.
describe("updateReview", () => { ... });
```

**Forme** :

- Vérifier un comportement observable (valeur renvoyée, erreur et son code, état persisté), pas l'enchaînement des appels internes.
- Nommer le test d'après la règle métier (« refuse un visiteur », « n'accorde pas l'XP deux fois pour le même livre »), jamais « should work ».
- Mutation sensible : le trio visiteur / non-propriétaire / propriétaire ou admin, rien de plus si aucune autre branche ne change.
- Horloge figée, ni réseau ni BDD réelle (voir Gotcha « Tests »).

**Compte rendu** : en fin de tâche, lister chaque test ajouté avec le risque qu'il couvre et confirmer qu'il a été vu échouer avant l'implémentation. Signaler tout test existant modifié, avec la raison et l'accord obtenu.

## Prompts de maquette

Quand on me demande un prompt pour maquetter un écran ou une fonctionnalité, il est destiné à Claude Design, qui applique le design system « Nuit d'Encre » (tiré de ce dépôt : tokens, ton, composants avec aperçus, logo, illustrations des titres). Les maquettes se font dans Claude Design avec ce design system, plus dans un artifact React. Le prompt ne porte donc que ce que le design system ne sait pas : la fonctionnalité, les données et les écrans.

Ne jamais mettre dans le prompt :

- un rôle (« Tu es un designer produit… ») ;
- la DA : couleurs, valeurs hsl, polices, rayons, ombres, langage des composants, interdits généraux (mode clair, violets, SaaS…) ; tout cela est dans le design system, et une valeur recopiée finit par diverger ;
- une consigne d'artifact React, de Tailwind ou de « fichier unique ».

Structure :

1. **En-tête** : « Utilise mon design system « Nuit d'Encre » (dans mes design systems) pour concevoir dans Claude Design… », le lien du dépôt et la branche, et la section de `CONTEXT.md` qui porte les décisions de la fonctionnalité.
2. **La fonctionnalité** : but, usage réel (appareil, moment, nombre de gestes), règles produit (XP, visibilité, limites), tirées de `CONTEXT.md` et du code, pas de mémoire.
3. **Données disponibles** : les vrais noms de champs et de types, les bornes (longueurs, valeurs nulles, cas limites comme `pageCount` à 0).
4. **Écrans** : un par sous-section, en partant des composants existants nommés (`LibraryGridCard`, `Banner`, `Modal`, `fieldVariants`…) plutôt qu'en les redécrivant, avec les états qui comptent.
5. **Livrable** : mobile d'abord (375 px) puis desktop ; états vide, chargement et erreur ; données fictives francophones ; tout en français, vouvoiement ; cibles tactiles ≥ 44 px.
6. **À éviter** : seulement ce qui est propre à cette fonctionnalité.

Avant de rendre le prompt, le confronter à `CONTEXT.md` et au code : un écran ne doit pas contredire une décision produit (exemple : le texte d'une note du carnet n'apparaît jamais dans le fil). Si la fonctionnalité demande une couleur, une police ou une variante absente du design system, le signaler au lieu de l'inventer.

## Gotchas

- **Proxy Vite → Docker** : le frontend appelle `/api` qui est proxifié vers `http://back:3310`. En dehors de Docker, ce proxy ne fonctionne pas — lancer via `docker compose up` obligatoirement.
- **fetchPolicy hybride** : l'Apollo Client utilise par défaut `cache-and-network` (watchQuery) / `cache-first` (query) pour une navigation instantanée. Les vues à fraîcheur critique conservent un `fetchPolicy: "network-only"` **explicite** au niveau du hook (whoami/`AuthContextProvider`, bannières `useSiteBanner`/`useSiteBanners`, favoris `FavoriteBookModal`). La fraîcheur post-mutation reste assurée par les `refetchQueries`.
- **Livres importés** : `isImported: true` signale un livre venant de Google Books / Open Library. Le champ `Book.isIncomplete` (FieldResolver) dit si la fiche est à compléter (summary par défaut, pageCount = 0, sans format, catégorie "Autre") et `Book.missingFields` nomme les champs (même chose pour `Author`, règle `services/authors/author-completion.ts`) : règle unique `missingImportedBookFields` / `isImportedBookIncomplete` (`services/books/imported-book.ts`), qui ouvre aussi l'XP de complétion, jamais recodée côté front ; la couverture n'en fait pas partie (aucun formulaire ne permet d'en déposer). Jamais d'auteur de remplacement : sans auteur dans les sources, l'aperçu le fait saisir et `importBook(isbn13, authorName)` le refuse sinon (`importAuthorName`, `services/books/import-author.ts`, code `AUTHOR_REQUIRED`). Aperçu (`previewBook`), import et `findBookCover` (bouton « Chercher une couverture » de la fiche, propriétaire ou admin, livre sans couverture seulement) passent par la même fusion `mergeIsbnLookup` : Open Library ne donne jamais résumé ni pages. Catégorie : `guessCategory` parmi celles qui existent, « Autre » au moindre doute. Pas d'ISBN-10 (colonne retirée, migration `1799000000000`) ; formats : `BOOK_FORMATS` (`types/book.ts`, enum Postgres `book_format_enum` et enum GraphQL `BookFormat`, migration `1800000000000`), l'import n'en pose aucun (`format` null, à compléter : les sources ne le donnent pas de façon fiable) ; la recherche accepte toujours un ISBN-10, converti en 13.
- **`slugify()`** est utilisé pour générer les URLs des livres et auteurs depuis leur titre/nom — s'assurer que les slugs sont bien formés avant navigation.
- **Package manager : pnpm uniquement** — workspace pnpm configuré dans `pnpm-workspace.yaml`.
- **Tests** — ciblés sur le sensible uniquement (auth, autorisations, XP, RGPD), pas de couverture exhaustive. Backend : Jest (`pnpm --filter backend test`) — services (`auth-service`, `grind/*`, `rgpd/*`, `reading/*`), `auth-checker`, `format-error`, `utils/current-user`, `rate-limiter`, `utils/{authorizations,banner-visibility}` et resolvers de mutations (appel direct de la méthode avec `makeContext(user)` — qui fournit `getUser` — /`makeUser`/`stubPersistence` de `src/test/factories.ts`, livres par `makeBook(overrides)` / `makeImportedBook(overrides)` plutôt qu'une fabrique locale, statiques TypeORM mockés via `jest.spyOn`, pas de BDD). Frontend : **Vitest** (`pnpm --filter frontend test`, environnement `node`) sur la logique pure — `lib/{profileActivity,filterMaps,utils,password,graphqlErrors,spoiler,leaderboard,monogram,readingGoal,readingDate,readingSession,isbn,goodreadsCsv,yearInReview,image,notification}`, `sections/feed/feedTargetHref`, validation de formulaires. Pas de tests de composants ni de hooks : il faudrait jsdom + Testing Library pour peu de valeur (la logique des hooks de liste tient dans les mappings de `filterMaps`, déjà couverts). Les tests de dates figent l'horloge (`vi.setSystemTime`). Jest tourne avec `maxWorkers: "25%"` (`jest.config.js`) : ts-jest type-checke dans chaque worker et la valeur par défaut sature la mémoire (workers tués par SIGKILL). Pour un simple contrôle de types côté backend, utiliser `pnpm --filter backend exec tsc --noEmit` (4 s) plutôt que `pnpm build`, qui compile vers `dist/` (`outDir` défini dans `tsconfig.json`).
- **Migrations TypeORM** : `datasource.ts` utilise `synchronize: false` ; les migrations sont jouées au boot, y compris en prod, sauf si `DB_MIGRATIONS_RUN="false"` (cf. `should-run-migrations.ts`). Les migrations sont dans `src/database/migrations/`. Le schéma initial est rejoué au boot après `docker compose down -v`. Logging SQL complet en dev, restreint à `error`/`warn` quand `NODE_ENV=production`.
- **Identifiants UUID** : toutes les entités utilisent une PK UUID (`@PrimaryGeneratedColumn("uuid")`, `gen_random_uuid()` natif PostgreSQL 15). Le scalaire GraphQL `ID` sérialise en string ; les ids sont des `string` côté back et front. Les URLs sont `/<uuid>-<slug>` et l'id est extrait via `slug.slice(0, 36)` (un UUID contient des tirets).
- **Admin & Profil implémentés et câblés** : `pages/Admin.tsx` (8 onglets — Dashboard, Utilisateurs, Livres, Auteurs, Catégories, Critiques, Bannières, Signalements — + `AnalyticsBar`, réservé à l'admin) et `pages/UserProfile.tsx` (hero éditable, stats, progression, favoris, activité) sont complets côté front ET backend. Backend : `AdminResolver` (`adminStats`, `recentActivity`, listes, suppressions), mutations de suppression réparties dans les resolvers de domaine (`deleteBook`/`deleteAuthor`/`updateCategory`/`deleteCategory`), `SiteBannersResolver` (CRUD + `activeSiteBanner`). Hooks front dans `hooks/admin/`. Les compteurs du profil viennent de la query `userProfileStats` (comptés dans les vraies tables, `finished` à null si la bibliothèque est cachée), jamais du journal, purgé après 13 mois.
- **Logs** : jamais de `console.*` dans le back (sauf `scripts/seed-database.ts`, outil CLI) : `logger` de `utils/logger.ts`, message en français, contexte en champs (`logger.error({ err, userId }, "…")`), erreur sous la clé `err`. Niveaux : `error` pour un échec du serveur, `warn` pour un échec attendu ou externe (catalogue, connexion refusée), `info` pour un événement notable. Jamais d'email, de mot de passe ni de jeton (masqués par précaution). TypeORM passe par `PinoTypeOrmLogger` (`database/config/typeorm-logger.ts`) : en prod, le SQL sans ses paramètres.
- **Serveur HTTP** : Express + `expressMiddleware` d'Apollo (`http-app.ts`), Apollo sur tout chemin (nginx transmet `/api`). `/health` et `/api/health` : 200 si la base répond, 503 sinon (HEALTHCHECK du `Dockerfile.prod`). Une route HTTP s'ajoute dans `mountRoutes`, avant Apollo. Nouvelles dépendances du back en dev : `docker compose up --build`.
- **Suivi d'erreurs** : PostHog (région UE), erreurs seulement. Back : `reportError(error)` (`services/monitoring/error-reporting.ts`) dans `formatError` (inattendues et `AppError` ≥ 500) et dans les `catch` de tâches en arrière-plan qui avalent l'erreur ; jamais pour une erreur du client. Front : `reportError` (`lib/errorReporting.ts`) dans `ErrorBoundary`, `ErrorElement` et sur `error` / `unhandledrejection`. Jamais d'identifiant de lecteur, jamais de capture automatique, de replay, de page vue ni de cookie : en ajouter demanderait un consentement. Toute URL passe par `withoutUrlQueries` (jetons des liens d'email). Piles du front lisibles grâce aux source maps servies publiquement (`build.sourcemap: true`, le dépôt étant public) ; nginx répond 404 pour tout fichier absent de `/assets/`, sans repli sur `index.html`.
- **Icônes** : migration vers `react-icons` terminée — `lucide-react` a été retiré des dépendances. Pour un équivalent lucide, utiliser le set `react-icons/lu` (préfixe `Lu`). Ne pas réintroduire `lucide-react`. Pour les glyphes animés/teintés sur mesure, primitif SVG inline `@/components/UI/Icon/Icon`.
- **Rate limiting** : un middleware (`middlewares/rate-limiter.ts`) existe ; le contexte expose l'IP client via `utils/client-ip.ts`, qui lit **uniquement** `X-Real-IP` (réécrit par le nginx du front grâce au module realip) et jamais `X-Forwarded-For`, falsifiable par le client. Le back n'étant joignable que par ce nginx en prod, l'en-tête est fiable. Si un CDN (Cloudflare…) est ajouté devant CapRover, déclarer ses plages dans `set_real_ip_from`. Couvert par `rate-limiter.test.ts` et `client-ip.test.ts`.
- **Politique de mot de passe** : définie une seule fois dans `utils/password-policy.ts` (8 à 255 caractères, majuscule, minuscule, chiffre, symbole) et appliquée à l'inscription (`CreateUserInput`) **et** au changement de mot de passe (`changePassword`). Miroir côté front dans `lib/password.ts` — le jeu de symboles est celui de `IsStrongPassword` (validator.js), une lettre accentuée n'en fait pas partie : garder les deux fichiers synchronisés.
- **Modification par l'admin** : `updateBook`/`updateAuthor` ne filtrent la recherche sur le propriétaire que pour les non-admins ; le contrôle `isOwnerOrAdmin` tranche ensuite. Ne pas remettre `user: { id: user.id }` inconditionnellement dans le `where`, cela rendrait le rôle admin inopérant.
- **Bonus critique détaillée** : `BookReviewsResolver` accorde `DETAILED_REVIEW_BONUS` (+50 XP) si `reviewText.length > 200`, une seule fois par livre (cf. `xpKey`).
- **Primitives partagées des pages détail** : après la refacto post-redesign (mergée), les pages livre/auteur s'appuient sur des composants mutualisés — `UI/Diamond`, `sections/shared/{CollectionSeam,SectionHairline,FicheManagementBar,Notice}` et `UI/EmptyStateCard`. Réutiliser ces primitives plutôt que recopier le markup. Les gros fichiers ont été éclatés en sous-composants frères (`profile/editProfile`, `profile/hero`, `library/favoriteBook`, `admin/{banners,categories,reviews,dashboard}`).
- **`reflect-metadata`** doit être importé avant TypeGraphQL/TypeORM dans `server.ts` — déjà en place, ne pas réorganiser les imports.
- **Decorators TypeScript** activés dans le backend (`experimentalDecorators: true`, `emitDecoratorMetadata: true`) — requis pour TypeORM et TypeGraphQL.
- **`schema.gql` auto-généré** : `emitSchemaFile: true` dans `buildSchema()` génère un fichier de schéma en développement — ne pas éditer manuellement.
- **Admin auto-créé** : `createAdmin()` est appelé au démarrage du serveur et crée l'admin si absent — configurer `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_USERNAME` dans `.env` (le rôle est toujours admin, `ADMIN_ROLE` n'est lue nulle part).
- **Seed hors dev** : le conteneur compilé n'a pas ts-node, le seed s'y lance par `node dist/scripts/seed-database.js` (en SSH, ou via le *Service Update Override* de CapRover, voir `docs/staging-setup.md`). Refusé partout sans `SEED_PASSWORD`, et en `NODE_ENV=production` sans `ALLOW_DESTRUCTIVE_SEED=true` (posée sur la préprod seulement).
- **Cloudinary côté serveur uniquement** : tous les uploads (avatar, bannière, couvertures importées) passent par le backend avec les clés API (`cloudinary.service.ts`). Le front n'envoie que des data URI, réduites avant l'envoi (`prepareImageForUpload` : bannière 2400 × 1200, avatar 512 × 512, WebP) ; aucun preset non signé n'est utilisé (l'ancien upload direct en preset public laissait n'importe qui écrire sur le compte Cloudinary). nginx accepte 12 Mo sur `/api` (borne du back encodée en base64), contre 1 Mo par défaut.
- **Contrainte unique** `(user, book)` sur `BookReview` — une seule critique par utilisateur par livre, géré par contrainte BDD.
- **Prettier 4 espaces** : tabWidth: 4 avec `prettier-plugin-tailwindcss` pour le tri automatique des classes Tailwind.
- **`CONTEXT.md` (public)** : source de référence sur le « pourquoi » du projet, lue par une IA qui rédige des posts. Le mettre à jour lors de toute décision importante (nouvelle fonctionnalité, changement de schéma ou migration, bug marquant) : décision, intention, alternative écartée, effet ou coût, avec le commit ou le fichier de référence. Ne jamais y inventer d'intention : la demander à l'utilisateur, ou décrire la décision sans intention. Style sobre, sans tiret cadratin. Ne rien y écrire de secret, de personnel ni sur la situation professionnelle de l'auteur.

## Environment Variables

### Backend (`app/backend/.env`)

| Variable                             | Rôle                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `APP_PORT`                           | Port du serveur Apollo (3310)                                                                         |
| `DB_HOST`                            | Hôte PostgreSQL (`db` dans Docker)                                                                    |
| `DB_PORT`                            | Port PostgreSQL (5432)                                                                                |
| `POSTGRES_DB`                        | Nom de la base de données                                                                             |
| `POSTGRES_USER`                      | Utilisateur PostgreSQL                                                                                |
| `POSTGRES_PASSWORD`                  | Mot de passe PostgreSQL                                                                               |
| `JWT_SECRET`                         | Clé de signature des tokens JWT                                                                       |
| `COOKIE_SECRET`                      | Clé de signature des cookies                                                                          |
| `ADMIN_EMAIL`                        | Email de l'utilisateur admin initial                                                                  |
| `ADMIN_PASSWORD`                     | Mot de passe de l'admin initial                                                                       |
| `ADMIN_USERNAME`                     | Nom d'utilisateur de l'admin                                                                          |
| `CLOUDINARY_CLOUD_NAME`              | Nom du cloud Cloudinary                                                                               |
| `CLOUDINARY_API_KEY`                 | Clé API Cloudinary                                                                                    |
| `CLOUDINARY_API_SECRET`              | Secret API Cloudinary                                                                                 |
| `GOOGLE_CLIENT_ID`                   | Client ID OAuth Google (échange + audience)                                                           |
| `GOOGLE_CLIENT_SECRET`               | Client secret OAuth Google                                                                            |
| `GOOGLE_BOOKS_API_KEY`               | Clé API Google Books (restreinte à l'IP du VPS et à l'API Books, projet sans facturation). Absente : quota anonyme partagé, souvent épuisé (429) ; Open Library reste interrogé |
| `GOOGLE_BOOKS_DAILY_LIMIT`           | Budget quotidien d'appels Google Books de ce back, tous usages confondus (défaut 800). Prod et préprod partagent la clé : la somme reste sous le quota du projet |
| `BREVO_API_KEY`                      | Clé API Brevo (envoi des emails). Absente en dev : mails affichés dans les logs ; obligatoire en prod |
| `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME` | Expéditeur des emails (validé dans Brevo)                                                             |
| `APP_URL`                            | Origine publique du front pour les liens des emails (dev : `http://localhost:5173`)                   |
| `CLOUDINARY_ROOT_FOLDER`             | Dossier racine des images (`staging` en préprod, absent en prod et en dev)                            |
| `SEED_PASSWORD`                      | Mot de passe des comptes du seed (obligatoire, aucun défaut)                                          |
| `ALLOW_DESTRUCTIVE_SEED`             | `true` en préprod seulement : sans elle le seed refuse de tourner en `NODE_ENV=production`            |
| `LOG_LEVEL`                          | Niveau des logs Pino (défaut : `info` en prod, `debug` en dev, `silent` en tests)                     |
| `POSTHOG_KEY`                        | Clé de projet PostHog (suivi d'erreurs). Absente : suivi désactivé (dev, tests). `POSTHOG_HOST` : défaut `https://eu.i.posthog.com` |

### Frontend (`app/frontend/.env`)

| Variable                | Rôle                                                 |
| ----------------------- | ---------------------------------------------------- |
| `VITE_GOOGLE_CLIENT_ID` | Client ID OAuth Google (public, GoogleOAuthProvider) |
| `VITE_APP_ENV`          | `staging` en préprod (bandeau « Préprod »), absente ailleurs |
| `VITE_POSTHOG_KEY`      | Clé de projet PostHog, au build. Absente : suivi d'erreurs désactivé |

## Deployment

- **Docker Compose** : stack 3 services — `front` (Node 24 Alpine, port 5173), `back` (Node 24 Alpine, port 3310), `db` (PostgreSQL 15, port 5433 exposé)
- **Réseau** : deux réseaux isolés — `frontend_network` (front ↔ back) et `backend_network` (back ↔ db)
- **Volumes** : `db_data` pour la persistance PostgreSQL ; montages de source pour le hot reload en dev
- **Health check** : la BDD doit passer `pg_isready` avant le démarrage du backend (`depends_on: condition: service_healthy`). En prod, le back a son HEALTHCHECK Docker sur `/health` (30 s, 3 échecs, 90 s de démarrage pour les migrations) ; `https://nuitdencre.fr/api/health` sert à la surveillance externe
- **Hot reload** : frontend via Vite polling (`usePolling: true`) ; backend via `ts-node-dev`
- **Commande de démarrage** : `docker compose up --build` depuis la racine du projet
- **En-têtes nginx (prod)** : `app/frontend/nginx/default.conf.template` pose nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy, HSTS et `server_tokens off`. La CSP est appliquée (`Content-Security-Policy`, après une phase Report-Only sans violation) : toute nouvelle origine externe (script, iframe, API appelée par le navigateur) doit y être ajoutée, sinon le navigateur la bloque. Les erreurs « Cross-Origin-Opener-Policy … window.closed » à la connexion Google viennent du script Google lui-même (popup protégée par COOP) et sont sans effet.
- **Production (CapRover)** : `Dockerfile.prod` par app (back : multi-stage, user non-root, `node dist/server.js` ; front : build Vite servi par nginx qui proxifie `/api` vers le back en même origine) et un `captain-definition` dans `app/backend` et `app/frontend`. Deux environnements liés chacun à une branche : **préprod** `origin/test` → apps `staging-nuit-encre-{front,back,db}` (`staging.nuitdencre.fr`, mot de passe HTTP CapRover, `X-Robots-Tag: noindex` posé par nginx sur tout hôte contenant « staging », bandeau `UI/EnvironmentBadge` via `VITE_APP_ENV=staging`) et **prod** `origin/main` → `nuit-encre-{front,back,db}`. Déploiement via `pnpm deploy:staging` / `pnpm deploy:prod` (ou `:back` / `:front` ; jamais `pnpm deploy`, commande intégrée de pnpm qui masque le script), `scripts/deploy.sh` récupérant la branche juste avant (jamais des commits locaux non poussés : pousser et attendre la CI d'abord). Circuit : push sur `test`, CI verte, `deploy:staging` et essais, puis `git push origin origin/test:main` et `deploy:prod`. `scripts/caprover-archive.sh` construit l'archive (dossier de l'app + `_workspace/` avec `pnpm-lock.yaml` et les manifestes du workspace) puis `caprover deploy -t`. Les `Dockerfile.prod` installent en `--frozen-lockfile` et ne se construisent qu'à partir de cette archive. Voir `docs/deployment-caprover.md`, `docs/caprover-setup.md`, `docs/staging-setup.md` (mise en place de la préprod) et `docs/brevo-setup.md` (envoi des emails : domaine, DNS OVH, clé API). Aucun secret dans le repo, les variables sont saisies dans CapRover.
- **CI GitHub Actions** (`.github/workflows/ci.yml`) : sur push vers `test`/`main` et sur PR ciblant ces branches — job frontend (lint, Vitest, `pnpm build`) et job backend (lint, `tsc --noEmit`, Jest), Node 24 comme les images Docker. Étapes ordonnées du moins cher au plus cher pour échouer au plus tôt ; le build du front couvre le typecheck (`tsc -b`) et le bundle Vite. Jeton en lecture seule et `timeout-minutes: 10` par job. Pas de hooks git locaux (husky) : la CI fait foi. Lint strict (`--max-warnings 0`) : un warning fait échouer la CI.
- **Protection de `main`** (ruleset GitHub) : suppression et force push interdits, checks `Frontend (lint, typecheck, test)` et `Backend (lint, typecheck, test)` requis. Les checks sont liés au commit : pousser d'abord sur `test`, attendre la CI verte, puis pousser le **même** commit sur `main` — un commit non vérifié poussé directement sur `main` est refusé. Renommer un job dans `ci.yml` casse la règle (le check requis n'existe plus) : mettre le ruleset à jour en même temps.

## Code Style

- **ESLint** : `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh` + `eslint-plugin-jsx-a11y` (strict, front)
- **Prettier** : 4 espaces, `prettier-plugin-tailwindcss` pour le tri des classes
- **TypeScript strict** : mode strict activé sur frontend et backend, `noUnusedLocals`, `noUnusedParameters`
- **Alias** : `@/*` → `src/*` (frontend uniquement, configuré dans `vite.config.ts` et `tsconfig.json`)
- **Formatage** : défauts Prettier (points-virgules, guillemets doubles) + `tabWidth: 4`, config unique `.prettierrc` à la racine. `pnpm format` / `pnpm format:check` depuis la racine (portée `app/*/src`), vérifié en CI. Le reformatage initial est listé dans `.git-blame-ignore-revs` (`git config blame.ignoreRevsFile .git-blame-ignore-revs`).
- **Module CommonJS** côté backend, **ESM** côté frontend (`"type": "module"`)
