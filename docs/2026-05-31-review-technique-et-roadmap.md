# Review technique & roadmap — Nuit d'Encre

> Revue initiale du 2026-05-31, **actualisée le 2026-11-26** (audit de sécurité terminé et en prod).
> La première partie fait l'état des lieux, la seconde fixe la suite.

## État au 2026-11-25

Le MVP est complet et déployable. Le projet avait été considéré comme terminé en juillet
2026, puis il a été repris en novembre 2026 pour être poursuivi sur du temps libre.

### Ce qui a été livré depuis la review initiale

| Phase | Contenu | État |
|-------|---------|------|
| 0 — Filet de sécurité | Migrations TypeORM, transactions XP, race condition auteur, Jest + Vitest, CI GitHub Actions, rate limiting, codes d'erreur `AppError` | ✅ 2026-06-10 |
| 1 — Pages manquantes | Profil (privé + public) et panel Admin (7 onglets + analytics), bannières de site | ✅ 2026-06-19 |
| 2 — Qualité / perf | DataLoaders, fetchPolicy hybride, `author.books` borné, `React.memo`, mutations typées, Error Boundary, barre XP animée | ✅ 2026-06-19 (leaderboard et logger non faits) |
| Redesign | Fiches « atelier du scribe », auth, erreurs, légal, boutons, loaders, Contact, `siteStats`, typo Tailwind, refacto post-redesign | ✅ 2026-06-24 |
| 3 — Social MVP | `UserLink`, follow (`UserFollow`), fil d'activité (`/fil`), **commentaires sur critiques** (`BookReviewComment`) | ✅ 2026-07 |
| Auth Google | `googleAuth` (échange de code + vérification de l'ID token), liaison de compte, rate limit dédié | ✅ 2026-07 |
| RGPD | Export JSON, suppression de compte (anonymisation en transaction), consentement explicite, script Google limité aux pages d'auth, polices auto-hébergées | ✅ 2026-07 |
| XP | Déduplication par cible (`xpKey` + index unique partiel) | ✅ |
| 4 — Prod | `Dockerfile.prod` multi-stage non-root (back) et nginx same-origin (front), `captain-definition`, migrations au boot (`DB_MIGRATIONS_RUN`), logging SQL restreint en prod, doc CapRover | ✅ en grande partie |
| Responsive | Pages publiques, admin, profil, formulaires, preview, modales (animations CSS) | ✅ en grande partie |
| Seed de démo | `pnpm seed:db` couvre tous les cas de l'app (follows, commentaires…) | ✅ |
| Audit de sécurité | Lots 1 à 6 : IP client, pagination bornée, Apollo 5, `requireUser`, `formatError`, visibilité (`isLibraryPublic`), sessions révocables, validation, limites de requête, CSP appliquée, checklist endpoints | ✅ 2026-11-25, en prod |

### Dette encore ouverte

- [x] **Purge RGPD** (✅ 2026-12-04) : tâche quotidienne du back, journal d'activité
      purgé après 13 mois, compte inactif depuis 3 ans prévenu 30 jours avant puis effacé.
      Clés d'XP dans `xp_grant` et compteurs du profil comptés dans les vraies tables,
      pour que la purge ne redonne pas d'XP ni ne fasse baisser les compteurs.
- [x] **Dépendances** (`joi`, Apollo Server 5, lockfile des Dockerfiles) : lot 2 de l'audit.
- [x] **Dépendances vulnérables** (2026-12-22) : 71 avis `pnpm audit` ramenés à 5, dont aucun
      critique (Vite 6, Vitest 4, transitives à jour). Restent `graphql-scalars` (scalaire
      `PhoneNumber`, absent du schéma), `@graphql-tools/utils` (version plafonnée par Apollo
      Server 5), `minimatch` et `glob` (outils de test et TypeORM). Dependabot
      (`.github/dependabot.yml`) propose ensuite les mises à jour chaque semaine.
- [ ] **TypeORM 1.x** : seule montée majeure du back possible aujourd'hui. Chantier séparé,
      à essayer en préprod : les tests simulent la base et ne verraient pas une régression SQL.
- [ ] **graphql 17, Apollo Server 6, `graphql-scalars` 2** : bloqués par `type-graphql`, qui
      exige graphql 16 et n'a pas de version 2 stable (dernière : `2.0.0-rc.4`, `rc.3` ici).
- [x] Pistes laissées par l'audit (2026-12-22) : « Déconnecter les autres appareils » dans
      l'onglet Sécurité du profil (`logoutOtherSessions`), pagination serveur des comptes et
      des critiques du panel (`adminUsers`, `adminReviews`).
- [x] **Logger structuré** (Pino) à la place des `console.*` : JSON en prod, texte en dev,
      requêtes SQL sans leurs paramètres en prod (✅ 2026-12-05).
- [x] **Suivi d'erreurs** front + back : PostHog (région UE), réduit aux erreurs, sans cookie
      ni capture automatique (✅ 2026-12-04, à la place de Sentry).
- [x] **Health check HTTP** : `/health` et `/api/health` (base pingée, 200 ou 503),
      HEALTHCHECK Docker, back passé sur Express (✅ 2026-12-05).
- [x] **Supervision externe** : Upptime (open source, GitHub Actions) sur `/api/health` et
      la page d'accueil toutes les 5 min, alerte par issue, page de statut publique
      (✅ 2026-12-05).
- [ ] Reliquats responsive : autres pages connectées.
- [x] **Import plus complet** : aperçu et import partagent la fusion Open Library + Google
      Books (résumé, pages et couverture n'étaient pris qu'à Open Library), ISBN-10 retiré,
      catégorie dans la notice, couverture hors du critère « incomplet » et bouton
      « Chercher une couverture » (✅ 2026-12-05).
- [x] Import : catégorie déduite des étiquettes des sources (2026-12-22), prise parmi les
      catégories existantes ; « Autre » au moindre doute.
- [x] **Formats d'édition** : grand format, semi-poche, numérique, livre audio ; « couverture
      souple » fusionné dans « broché ».
- [x] Import : plus de « broché » d'office, le format est un champ à compléter.
- [x] Date de naissance saisie sans barres (masque JJ/MM/AAAA), icônes des champs centrées.
- [x] **Règles servies par le back** : champs à compléter nommés dans le bandeau, titres et
      barème d'XP, niveau plafonné à 10, filtre du fil en SQL avec pagination.

### État des fonctionnalités

| Domaine | Score | Notes |
|---------|-------|-------|
| Core (livres/auteurs) | 9/10 | Solide |
| Recherche & import hybride | 9/10 | BDD d'abord, puis Google Books + Open Library |
| Critiques, votes, commentaires | 9/10 | Balises spoiler `||…||` |
| Bibliothèque perso | 8/10 | 5 statuts (dont « abandonné »), relectures, carnet de lecture, listes perso ordonnées et commentées, import Goodreads |
| Gamification | 9/10 | XP/niveaux/titres + barre XP + classement mensuel + défi annuel ; pas de succès |
| Social | 8/10 | Follow, fil, commentaires, notifications, signalement et modération |
| Découverte | 8/10 | Citations avec likes, listes publiques des lecteurs sur la fiche livre, livres de la même catégorie, auteurs proches, livres aimés par ses abonnements |
| Admin | 9/10 | Complet, file de modération partagée avec le rôle modérateur |
| Notifications | 8/10 | Calculées à la lecture : abonnés, commentaires, votes, likes, issue des signalements, masquages |

---

## Benchmark : ce que font les autres applications

Repères tirés de Babelio, Goodreads, StoryGraph, Hardcover, Gleeph et Booknode.

| Fonctionnalité | Chez qui | État chez nous |
|---|---|---|
| **Citations** d'un livre, avec likes | Babelio (fonctionnalité phare) | fait (likes, « pour moi seul », saisie depuis le carnet) |
| **Progression de lecture** (page / %) et notes de lecture | StoryGraph, Hardcover, Goodreads | fait (carnet de lecture) |
| **Statut « abandonné » (DNF)** et **relectures** | StoryGraph, Hardcover | fait |
| **Défi de lecture annuel** | Goodreads, StoryGraph | fait |
| **Bilan annuel / statistiques** (pages, genres, rythme) | StoryGraph, Hardcover | fait (diapositives, partage par lien et image) |
| **Listes / étagères perso** publiques | Babelio, Hardcover | fait (privées ou publiques, ordre et mot par livre, vitrine sur la fiche) |
| **Balises spoiler** dans les critiques | tous | fait |
| **Humeur et rythme** d'un livre | StoryGraph | absent |
| **Import CSV** Goodreads / Babelio | StoryGraph, Hardcover | fait pour Goodreads |
| **Scan du code-barres ISBN** | Gleeph, Hardcover | recherche ISBN présente, pas de caméra |
| **Lectures communes / clubs** | Babelio, Gleeph | absent |
| **Notifications** | tous | fait (calculées à la lecture, votes et likes anonymes) |

---

## Roadmap

### Palier 0 — Audit de sécurité (préalable)

- [x] Lots 1 à 6 de l'audit (`docs/audits/2026-11-25-audit-securite.md`, document local),
      terminés le 2026-11-25 et déployés.
- Conséquence : tout nouvel endpoint de la roadmap suit la **checklist de `CLAUDE.md`**
  (`requireUser`, `PaginationInput`, `utils/visibility.ts`, `@Field` uniquement sur le public,
  rate limit des appels externes, test d'autorisation).

### Palier 0 bis — Sécurité de l'inscription (complément de l'audit)

Constat : l'inscription par email et mot de passe ne prouve pas que l'adresse appartient
à celui qui s'inscrit, et `resolveOrCreateGoogleUser` (`auth-service.ts`) rattache un
compte Google à tout compte local de même email. Quelqu'un peut donc créer un compte avec
l'adresse d'une autre personne avant elle : quand la vraie personne se connecte ensuite
avec Google, le compte est rattaché et l'attaquant garde l'accès par son mot de passe.

- [x] **Refus des emails jetables** à l'inscription : bibliothèque `mailchecker` (environ
      55 000 domaines, MIT), validateur class-validator sur l'email de `CreateUserInput`,
      `BAD_USER_INPUT` et message neutre. Inutile pour Google, qui garantit l'adresse.
      C'est un premier filtre : la vérification d'email fait le vrai travail.
- [x] **Envoi d'emails** : Brevo (société française, hébergement en UE, 300 mails/jour
      gratuits) de préférence, Resend (meilleure API, 3 000/mois gratuits) en alternative,
      derrière une interface `services/mail/` pour pouvoir changer de service. Cloudflare
      Email Service écarté : en bêta, payant (Workers Paid) et DNS chez OVH. Enregistrements
      SPF / DKIM / DMARC sur le DNS OVH, clé API en variable CapRover, service ajouté aux
      sous-traitants de la politique de confidentialité.
- [x] **Vérification d'email obligatoire** : colonne `emailVerifiedAt` (migration) et
      table de jetons (hash SHA-256, expiration 24 h, usage unique), mutations
      `verifyEmail(token)` et `resendVerificationEmail` (rate limit dédié), page front
      `/verifier-email`. **Connexion refusée** tant que l'email n'est pas vérifié, avec
      un code d'erreur dédié pour proposer le renvoi du lien. Les comptes Google sont
      vérifiés dès leur création. Les comptes existants (base de test, pas de vrais
      utilisateurs) ne sont pas marqués vérifiés et doivent vérifier leur adresse.
- [x] **Rattachement Google sécurisé** : sur un compte local non vérifié, la connexion
      Google prouve qui possède l'adresse. Le mot de passe est effacé, `tokenVersion`
      incrémenté (fin des sessions ouvertes) et l'email marqué vérifié.
- [x] **Mot de passe oublié** : même mécanisme de jeton par email (lien de 60 minutes).
      Une réinitialisation incrémente `tokenVersion` et vérifie l'adresse.
- [x] **Finitions des écrans de compte** : écrans centrés, bouton pour afficher le mot
      de passe, case des conditions contrôlée aussi côté serveur (`acceptTerms` dans
      `CreateUserInput`).
- Livré et en prod le 2026-11-27 avec Brevo : domaine `nuitdencre.fr` authentifié (code
  Brevo, DKIM, DMARC `p=none` chez OVH), expéditeur `no-reply@nuitdencre.fr`, clé API
  restreinte aux IP du VPS. Procédure : `docs/brevo-setup.md`. Inscription, confirmation
  et mot de passe oublié testés en prod.
- Suite côté exploitation : désactiver le suivi des ouvertures et des clics de Brevo
  (pixel de suivi et liens réécrits), puis passer DMARC en `p=quarantine` après quelques
  semaines de rapports sans échec.
- Tests : jeton expiré, déjà utilisé ou inconnu ; connexion refusée sans vérification ;
  rattachement Google sur un compte non vérifié (mot de passe effacé, sessions révoquées) ;
  domaine jetable refusé ; rate limit du renvoi.

### Palier 1 — Gains rapides (un week-end chacun)

- [x] **Statut DNF (« abandonné »)** (✅ 2026-11-26, sans action dans le fil, visible seulement dans la bibliothèque) : nouvelle valeur `ABANDONED` dans `ReadingStatus`,
      exclue des stats de livres lus et sans XP de lecture terminée. Visibilité dans le fil :
      action de bibliothèque, donc masquée par `onlyVisibleActions` si `isLibraryPublic` est faux.
- [x] **Balises spoiler** dans les critiques et commentaires (syntaxe `||texte||`, rendu
      flouté au clic, bouton « Spoiler » sous le champ) (✅ 2026-11-26).
- [x] **Leaderboard** : page `/classement`, XP du mois (heure de Paris, remise à zéro
      mensuelle) ou depuis toujours, tous les lecteurs ou ses abonnements ; top 50, podium,
      rang du lecteur hors du top ; admin exclu (✅ 2026-11-26).
- [x] **Défi de lecture annuel** : entité `ReadingGoal` par année, jauge sur le profil,
      10 XP par livre visé à l'atteinte (plafond 500) et action dans le fil ; compte les
      livres lus datés dans l'année, champ « Lu le » dans la bibliothèque (✅ 2026-11-26).
- [ ] **Dette hors audit** : `type-graphql` stable (pas encore publié, voir plus haut) ; ~~purge RGPD~~ et
      ~~suivi d'erreurs~~ faits le 2026-12-04, ~~health check~~ et ~~Pino~~ le 2026-12-05.

### Palier 2 — Le cœur lecteur

- [x] **Progression et journal de lecture** : entité `ReadingSession` (page atteinte, date,
      note optionnelle). Ouvre les relectures (plusieurs lectures d'un même livre),
      alimente le fil d'activité et permet de l'XP de régularité. Visibilité : action de
      bibliothèque, soumise à `isLibraryPublic` (`canViewLibrary`, `onlyVisibleActions`).
      *Back livré le 2026-11-30, interface le 2026-12-01 ; en prod (✅ 2026-12-01).*
- [x] **Citations** : entité `Quote` (livre, texte, page, auteur de la saisie), likes,
      section sur la fiche livre et sur le profil, saisie depuis le carnet. Publiques par
      défaut, « pour moi seul » possible, spoiler sur la citation entière.
      *Livré sur `test` le 2026-12-02 (✅).*
- [x] **Listes perso** publiques ou privées (« Mes polars nordiques »), partageables :
      entités `BookList` et `BookListItem`, n'importe quel livre du catalogue, statut du
      lecteur qui regarde, ordre et mot par livre, vitrine sur la fiche livre, annonce dans
      le fil à partir de trois livres. *Livré et en prod le 2026-12-03 (✅).*

### Palier 3 — Rétention et social

- [x] **Notifications in-app** : nouveau follower, commentaire sur une critique, vote utile,
      like de citation. Calculées à la lecture (aucune table), polling, votes et likes groupés
      et anonymes. *Livré sur la branche `feat/notifications` le 2026-12-09.*
- [x] **Bilan de l'année** façon « Wrapped » : diapositives plein écran, partage par lien
      et par image, ouvert le 1er décembre. *Livré sur test le 2026-12-05.*
- [x] **Recommandations** : « Dans la même catégorie » sur la fiche livre, « Auteurs
      proches » sur la fiche auteur, « Aimés par vos abonnements » dans le fil ; ce qui n'est
      pas encore dans la bibliothèque passe d'abord. *Livré sur la branche
      `feat/recommandations` le 2026-12-10.*
- [x] **Modération et signalement** : tout contenu d'un lecteur et toute fiche se signalent
      (motif, précision) ; l'admin et un modérateur masquent (réversible) ou classent depuis
      l'onglet « Signalements », une fiche se corrige ; signaleur et auteur notifiés, signaleur
      jamais nommé. *Livré sur la branche `feat/moderation` le 2026-12-10.*

### Palier 4 — Gros chantiers

- [x] **Import CSV** Goodreads : aperçu avant envoi, livres du catalogue rangés aussitôt,
      les autres cherchés en tâche de fond (Open Library, puis Google Books), suivi et
      rapport des introuvables. *Livré sur la branche `feat/import-csv` le 2026-12-22.*
- [ ] **Import CSV** Babelio, à partir d'un vrai fichier d'export.
- [ ] **PWA + scan de code-barres** ISBN par la caméra.
- [ ] **Lectures communes** : groupe autour d'un livre, jalons par chapitre, discussion
      protégée des spoilers.

### Ordre recommandé

0. ~~Terminer l'audit de sécurité~~ : fait le 2026-11-25.
   ~~Palier 0 bis (sécurité de l'inscription)~~ : fait et en prod le 2026-11-27.
1. ~~**Progression de lecture**~~ (en prod le 2026-12-01), ~~**citations**~~ (2026-12-02) puis ~~**listes**~~ (2026-12-03) : ce sont les
   raisons de revenir sur l'application au quotidien, et le fil, les notifications et le
   bilan s'appuient dessus.
   ~~**Défi annuel**~~ : fait le 2026-11-26.
2. ~~**Dette ciblée**~~ : ~~purge RGPD~~ (2026-12-04), ~~suivi d'erreurs~~ (PostHog UE,
   2026-12-04), ~~health check HTTP~~ et ~~Pino~~ (2026-12-05). Les montées majeures
   attendent : TypeORM 1.x est risqué pendant que le site sert de démo, graphql 17 est
   bloqué par `type-graphql`, dont la version stable n'est pas publiée.
3. ~~**Bilan de l'année**~~ (sur test le 2026-12-05) : seul point du palier 3 à faire tout de suite,
   pertinent en décembre, montrable, et il met en valeur le carnet, le défi, les citations
   et les listes. Suppose des lectures datées dans l'année sur les comptes de démo.
4. Le reste du palier 3 : ~~notifications~~ (2026-12-09), ~~recommandations~~ (2026-12-10), ~~modération~~ (2026-12-10).
5. ~~**Dette courte**~~ (2026-12-22), avant le palier 4 : catégorie à l'import, déconnexion des
   autres appareils, pagination admin, dépendances.
6. **Palier 4** : ~~import CSV Goodreads~~ (2026-12-22, un nouveau lecteur arrive avec sa
   bibliothèque), puis PWA et scan, puis lectures communes, qui
   supposent des lecteurs actifs.

---

## Annexe — Historique des décisions

- **2026-05-31** : ordre validé « finir Admin + Profil → améliorations → social ».
- **2026-06-26** : re-priorisation, sprint Social MVP (profils accessibles, follow, fil)
  avant le production-grade. Pas d'annuaire ni de recherche d'utilisateurs : la découverte
  passe par les critiques et le flux global.
- **2026-07** : commentaires sur critiques, auth Google, RGPD, mise en production CapRover.
  Projet considéré comme terminé.
- **2026-11-25** : reprise du projet, nouvelle roadmap ci-dessus. Audit de sécurité lancé
  (`docs/audits/2026-11-25-audit-securite.md`), il passe avant la roadmap fonctionnelle.
- **2026-11-26** : audit terminé (lots 1 à 6) et en prod, la roadmap fonctionnelle démarre.
- **2026-11-27** : ajout du palier 0 bis (emails jetables, vérification d'email avec
  connexion bloquée, rattachement Google sécurisé, mot de passe oublié), à faire avant le
  palier 2. Envoi par Brevo de préférence (français, UE), Resend en alternative.
  Le même jour : palier livré et déployé (Brevo configuré, domaine authentifié), écrans
  de compte retouchés.
- **2026-11-30** : progression de lecture, back livré (sessions numérotées par lecture, notes
  partageables une à une, XP du jour 5 et série de 7 jours 50, limités à aujourd'hui et hier ;
  le défi compte la date de fin quel que soit le statut). Commentaires sur session reportés
  au palier 3 avec les notifications. Interface en conception.
- **2026-12-01** : interface de la progression livrée : saisie rapide « Noter ma page »
  (feuille mobile, modale desktop) depuis la bibliothèque et la fiche, jauge de pages sur les
  livres en cours, bloc « Ma lecture » avec journal par lecture, carnet d'un autre lecteur en
  lecture seule, notes partagées et séries dans le fil, toasts d'XP. Retouches mobiles de la
  bibliothèque (barre de filtres, statut, date « Lu le », méta des cartes). Poussé et déployé
  le même jour ; prochaine étape : les citations.
- **2026-12-01** : séparation des environnements. La prod tournait sur `test` : elle passe
  sur `main`, et `test` part sur une préprod (`staging.nuitdencre.fr`, mot de passe HTTP,
  `noindex`, seed de démo). Scripts `deploy:staging` / `deploy:prod`, procédure dans
  `docs/staging-setup.md`.

- **2026-12-02** : chantier recherche (hors roadmap) : ISBN complet seulement, tolérance
  aux fautes de frappe (pg_trgm), édition francophone et priorité au français pour Open
  Library, clé Google Books sans facturation avec budget quotidien. En prod.
- **2026-12-02** : citations. Deux usages (recueil personnel et vitrine du livre), le
  carnet comme porte d'entrée. Publiques par défaut indépendamment de la bibliothèque,
  « pour moi seul » possible ; likes anonymes ; 20 XP par livre et 5 XP par like reçu ;
  citations publiques anonymisées à l'effacement du compte. Section dans la pile de la
  fiche plutôt que des onglets (tri « Les plus aimées », « Récentes », « Mes citations ») ;
  « Mes citations » aussi dans « Ma lecture », bloc désormais placé après le résumé et la
  notice. Prochaine étape du palier 2 : les listes perso.
- **2026-12-03** : listes perso, dernier point du palier 2. Deux usages (ranger pour soi,
  partager ses goûts) ; une liste contient tout livre du catalogue et montre le statut du
  lecteur qui regarde ; favoris laissés à part. Privée par défaut, 50 listes de 200 livres
  au plus, 20 XP une fois pour la première liste publique d'au moins trois livres, annonce
  dans le fil au même seuil, vitrine sur la fiche à partir de deux livres. Écrans conçus
  dans Claude Design (bibliothèque, page de liste, « Ajouter à une liste », profil, fiche,
  fil). Le même jour : refonte des composants partagés (confirmation unique, pieds de
  dialogue, chemins de fiche) et contrôle de duplication `jscpd` en CI. Palier 2 terminé ;
  prochaine étape : la dette du palier 1 ou le palier 3, au choix.
- **2026-12-03** : ordre fixé pour la suite (listes déjà en prod) : dette ciblée (purge
  RGPD, Sentry, health check, Pino) avant toute fonctionnalité, puis le bilan de l'année
  seul du palier 3. Les montées majeures de dépendances sont reportées.
- **2026-12-04** : purge RGPD livrée sur test. Suivi d'erreurs : PostHog (région UE) plutôt
  que Sentry, limité aux erreurs (ni cookie, ni replay, ni statistiques d'usage, qui
  demanderaient un consentement).
- **2026-12-05** : purge et suivi d'erreurs en prod. Health check HTTP (back passé du serveur
  standalone d'Apollo à Express, HEALTHCHECK Docker) et logs Pino (JSON en prod). Dette
  ciblée terminée, en prod le même jour, et supervisée par Upptime (sondes externes, page
  de statut). Prochaine étape : le bilan de l'année.
- **2026-12-05** : bilan de l'année livré sur test. Choix : diapositives plein écran plutôt
  qu'une page qui défile, visibilité de la bibliothèque, partage par lien et par image (canvas),
  ouverture le 1er décembre et mise en avant jusqu'à fin janvier. Prochaine étape : la suite
  du palier 3 (notifications, recommandations, modération).
- **2026-12-05** : passe d'accessibilité (branche `a11y`) : bulles Radix à la place des
  `title` (seulement sur un texte réellement coupé), focus des modales, lien d'évitement,
  cartes en vrais liens, titres de page (format unique « Sujet | Nuit d'Encre »), cadre
  unique des modales (`DialogFrame`), `eslint-plugin-jsx-a11y` strict.

- **2026-12-08** : palier 3, ordre fixé pour une vitrine sans lecteurs réels (captures pour
  le portfolio) : notifications, recommandations, puis modération. Notifications calculées à
  la lecture dans les tables sources plutôt qu'une table `Notification` ; votes et likes
  groupés et anonymes (promesse existante) ; commentaires sur les séances du carnet laissés à
  un chantier ultérieur, après la modération. Maquette faite dans Claude Design.
- **2026-12-09** : notifications livrées sur `feat/notifications` (cloche, panneau, page,
  seed de démonstration sur le compte d'Élise).
- **2026-12-10** : recommandations livrées sur `feat/recommandations`. Le « pour toi » calculé
  sur l'historique de lecture est remplacé par trois sections contextuelles : même catégorie
  sur la fiche livre (« Autre » exclue), auteurs proches par catégorie dominante sur la fiche
  auteur, livres recommandés, en favori ou notés 4 ou 5 par ses abonnements en tête du fil.
  Trois queries dédiées, chargées à part de la fiche. Seed élargi (Fantastique, Fantasy,
  Policier). Prochaine étape : modération et signalement.
- **2026-12-10** : modération livrée sur `feat/moderation`. Masquer plutôt que supprimer
  (colonne de masquage sur chaque contenu, lue par `utils/visibility.ts`), file regroupée
  par contenu en trois sections, rôle modérateur qui n'ouvre que l'onglet « Signalements »
  et ne juge ni l'admin ni lui-même. Pas de suspension de compte. Maquette faite dans
  Claude Design. Palier 3 terminé.
- **2026-12-22** : dette courte traitée avant le palier 4. Catégorie d'un import : genre
  dominant des étiquettes, seulement parmi les catégories créées par l'admin. « Se déconnecter
  partout » garde la session en cours, comme le changement de mot de passe.
- **2026-12-22** : import Goodreads livré sur `feat/import-csv`. Maquette faite dans Claude
  Design. Prochaine étape : PWA et scan de code-barres.

Specs et plans détaillés : `docs/superpowers/specs/` et `docs/superpowers/plans/`.
