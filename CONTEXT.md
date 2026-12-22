# Nuit d'Encre : contexte du projet

Document de référence sur le « pourquoi » du projet : intentions, décisions, difficultés et limites. Le code et le README décrivent le « quoi ».

## En une phrase

Une bibliothèque en ligne sociale et gamifiée : chaque lecteur y tient sa bibliothèque, écrit des critiques, recommande des livres, suit d'autres lecteurs et gagne de l'XP en enrichissant un catalogue commun.

## Déclencheur

- Goût personnel pour la lecture.
- Envie d'un projet personnel de grande taille, pensé comme un produit viable de bout en bout : infrastructure, sécurité, conformité, rétention des utilisateurs.
- C'est un projet de démonstration, pas un service destiné à un vrai public. Il est pourtant construit avec les exigences d'une mise en production (RGPD, CI, déploiement).

## Décisions produit

### La gamification sert à construire le catalogue

- Décision : l'XP récompense l'enrichissement du catalogue autant que la lecture. Ajouter un livre (50 XP), un auteur (30), importer un livre (30), compléter une fiche incomplète (50).
- Intention : pousser les utilisateurs à saisir leurs lectures en cours et passées, pour que le catalogue grandisse avec l'usage au lieu d'être rempli à la main par l'auteur du projet, ce qui aurait pris un temps considérable.
- Effet : les livres importés depuis une source externe arrivent souvent incomplets : en catégorie « Autre » quand le genre n'est pas net, et avec le résumé par défaut ou 0 page quand aucune source ne les fournit. Ils sont signalés comme tels, et les compléter rapporte de l'XP. La couverture ne compte pas : aucun formulaire ne permet d'en déposer une (voir « Pas d'ISBN-10, pas de couverture déposée à la main »).

### Un bonus pour les critiques développées

- Décision : +50 XP de bonus pour une critique de plus de 200 caractères, en plus des 100 XP de la critique (`book-review-resolver.ts`).
- Intention : encourager des critiques réfléchies et argumentées plutôt qu'un simple « bon livre ».

### L'XP ne se perd jamais

- Décision : une action annulée (retirer un livre, une recommandation, un vote) ne retire pas l'XP gagnée.
- Intention : perdre de l'XP, voire un niveau, serait frustrant et difficile à comprendre pour l'utilisateur.
- Alternative écartée : retirer l'XP à l'annulation. Pas retenue pour la raison ci-dessus.
- Coût : il faut alors empêcher de gagner de l'XP en boucle en annulant puis refaisant la même action (voir Décisions techniques).

### Effacement de compte : anonymiser plutôt que supprimer

- Décision : à la suppression d'un compte, les votes et le journal d'activité sont supprimés. Les critiques, recommandations et commentaires sont conservés sous « Lecteur supprimé ». Les livres et auteurs créés restent au catalogue.
- Intention : ne pas faire disparaître un contenu que la communauté a construit et que d'autres lecteurs ont lu, tout en respectant le droit à l'effacement.
- Contexte : chantier RGPD mené en vue de la mise en production, par exigence personnelle de conformité, même pour un projet de démonstration. Il comprend l'export des données en JSON, le consentement explicite à l'inscription et les mentions légales.

### Aucun tiers chargé sans nécessité

- Décision : les polices sont auto-hébergées au lieu d'être chargées depuis Google Fonts (`9f396c3`). Le script Google OAuth n'est chargé que sur les pages de connexion et d'inscription (`a43cf95`).
- Raison (messages de commit) : ces appels transmettaient l'adresse IP du visiteur à Google, ou pouvaient déposer des cookies, sans base légale claire. Cela contredisait la politique de confidentialité d'un site qui n'a aucun traceur par ailleurs.

### Un social volontairement limité

- Décision : suivre d'autres lecteurs, fil d'activité, commentaires sur les critiques. Pas d'annuaire ni de recherche d'utilisateurs : on découvre les autres lecteurs par leurs critiques, et le flux global s'affiche quand le fil est vide. Pas de notifications ni de modération.
- Intention : limiter le projet à un MVP complet plutôt que de pousser chaque domaine au maximum.
- Suite : décision revue à la reprise du projet (palier 3 de la roadmap) ; notifications d'abord (voir « Des notifications calculées à la lecture »), recommandations ensuite (voir « Des recommandations là où l'on se demande quoi lire ensuite »), modération enfin.

## Décisions techniques

### Déduplication de l'XP par cible

- Décision : chaque gain d'XP porte une clé (`xpKey`) construite à partir d'un identifiant stable (livre, ISBN, auteur, couple critique/votant). Un index unique partiel `(userId, type, xpKey)` empêche d'accorder deux fois le même gain.
- Intention : rendre sûre la règle « l'XP ne se perd jamais ».
- Détails : la clé ne dérive jamais d'une entité qu'on peut supprimer puis recréer (entrée de bibliothèque, critique, vote). En cas de requêtes concurrentes, l'index unique départage : la violation `23505` est traitée comme « déjà accordée ». L'attribution d'XP et son journal sont écrits dans la même transaction.
- Coût assumé : les actions antérieures à la migration n'ont pas de clé et peuvent rapporter une dernière fois.
- Référence : `d3aafae`, `services/grind/grant-xp-service.ts`, `utils/xp-keys.ts`, migration `1785000000000`.
- Évolution (décembre 2026) : la clé a quitté le journal d'activité pour sa propre table `xp_grant` (utilisateur, type, clé, sans date ni texte), parce que le journal est désormais purgé après 13 mois ; laisser la clé dans le journal aurait permis de regagner une XP à la purge. Migration `1796000000000`, `94e253a`.

### Recherche hybride : base locale et catalogues externes

- Décision : la recherche interroge la base locale (`searchBooks`, pages de 24 avec « Voir plus », triées par pertinence : titre exact, titre qui commence par la requête, nom complet de l'auteur) et, toujours, Google Books et Open Library en parallèle (`searchExternalBooks`, `Promise.allSettled`). Les deux requêtes sont séparées pour que la base, quasi instantanée, s'affiche sans attendre les catalogues externes, qui prennent parfois plusieurs secondes. Les résultats externes sont dédupliqués par ISBN13 et par œuvre (titre et auteur sans accents, casse ni ponctuation), et ceux déjà en base sont écartés. La requête est découpée en mots, chacun devant apparaître dans un champ : « Victor Hugo » ou « hugo misérables » trouvent leur cible, ce qui échouait quand la requête entière était comparée au prénom puis au nom.
- Intention : proposer l'import même quand la base connaît déjà plusieurs livres de la requête. Avant, dès 5 résultats en base, aucun appel externe n'était fait : avec 5 livres d'un auteur dans la maison, ses autres ouvrages devenaient introuvables.
- Contrepartie : les appels externes sont plus fréquents. Ils passent par un cache mémoire de 30 minutes par requête normalisée, partagé entre tous les visiteurs (une requête en cache ne consomme rien), un budget de 30 recherches externes par IP et par 5 minutes, et un plafond global de 600 par heure pour le quota de Google Books. Budget épuisé : seuls les résultats de la base sont renvoyés. Une réponse externe vide (souvent une panne ou un délai dépassé) n'est pas mise en cache.
- Tolérance aux fautes : à partir de 4 lettres, un mot peut correspondre à une faute près (similarité de mot de l'extension PostgreSQL pg_trgm), « miserable » trouve « Les Misérables ». Le seuil dépend de la longueur : 0,6 pour 4 ou 5 lettres, car un mot court ressemble vite à un autre (« paris » trouvait « Si par une nuit… » à 0,5), et 0,5 dès 6 lettres, pour rattraper une inversion (« tolkein » plafonne à 0,5 face à « Tolkien »). Mesuré sur le catalogue de démo avant de trancher. Pas d'index trigramme pour l'instant : la condition porte sur des colonnes de deux tables reliées par OR, que PostgreSQL ne sait pas servir par index, et le catalogue reste assez petit pour un parcours complet. La fonction `immutable_unaccent` est en place pour un index d'expression le jour où il servira.
- ISBN : seul un ISBN complet (10 ou 13 chiffres, un ISBN-10 étant converti) est cherché dans la colonne ISBN. Comparer chaque mot à l'ISBN faisait remonter tout livre dont l'ISBN contient « 979 » ou « 1984 ».
- Limites connues : Open Library donne le titre de l'œuvre, parfois dans la langue d'origine même pour une édition française, et la même œuvre peut y exister plusieurs fois sous des auteurs saisis différemment (traducteur, éditeur, cyrillique) ; ces doublons ne sont pas fusionnés, faute de critère sûr.
- Langue : Open Library renvoie des œuvres, avec les ISBN et les langues de toutes leurs éditions. La langue affichée était la première de la liste (« fin » pour Crime et Châtiment) et l'ISBN une édition quelconque. L'édition retenue est désormais francophone quand elle existe (préfixes ISBN 978-2 et 979-10), la langue n'est annoncée que si elle est sûre, et les résultats en français passent en tête. Le paramètre `lang` d'Open Library a été essayé et n'a pas d'effet visible sur les résultats.
- Clé Google Books : sans clé, les appels tombent dans un quota anonyme partagé, régulièrement épuisé (429). La clé appartient à un projet Google Cloud sans compte de facturation, restreint à l'API Books et à l'IP du serveur : rien ne peut être facturé. Le back plafonne lui-même ses appels sous le quota gratuit (`GOOGLE_BOOKS_DAILY_LIMIT`, recherches, aperçus et imports confondus ; 700 en prod, 100 en préprod qui partage la clé) et cesse d'appeler Google pendant une heure après un 429, Open Library prenant le relais. Guide : `docs/google-books-setup.md`.
- Autre choix : un livre externe passe par une page de prévisualisation (`/books/preview/:isbn13`) avant d'être enregistré.
- Référence : `graphql/resolvers/book/book-search-resolver.ts`, `services/books/external-book-search.ts`, `services/books/open-library.service.ts`, `utils/search-terms.ts`, migration `1792000000000-AddTrigramSearch.ts`.

### Un livre importé a toujours un auteur réel

- Décision : quand ni Open Library ni Google Books ne donnent l'auteur d'un livre, l'aperçu demande de le saisir avant l'import, et l'API refuse l'import sans lui (code `AUTHOR_REQUIRED`). Une œuvre sans auteur connu s'importe sous « Anonyme », comme dans les catalogues de bibliothèque.
- Avant : l'import rattachait ces livres à un auteur « Auteur inconnu », une seule fiche partagée. Elle regroupait des livres sans rapport, alimentait « Du même auteur » et « Auteurs proches », passait pour une fiche à compléter (XP comprise), et la renommer aurait attribué tous ces livres au nouvel auteur.
- Intention : un livre a toujours un auteur, même quand on ne le connaît pas. Une fiche auteur de remplacement n'a pas de sens.
- Alternatives écartées : rendre l'auteur d'un livre facultatif (contraire à cette règle, et migration lourde) ; traiter « Auteur inconnu » comme une étiquette exclue partout, à la manière de la catégorie « Autre » (la fiche aurait continué d'exister).
- Effet : le champ n'apparaît que si aucune des deux sources ne connaît l'auteur (fusion `mergeIsbnLookup`), un cas rare pour un livre qui a un ISBN. Aucune donnée de prod n'était concernée ; seul le seed de la préprod contenait cet auteur.
- Référence : `services/books/import-author.ts`, `components/sections/book/preview/PreviewDetails.tsx`.

### Calculs côté serveur et DataLoaders

- Décision : les valeurs dérivées (note moyenne, nombre de critiques, présence en bibliothèque, compteurs d'abonnés, titre) sont des FieldResolvers calculés côté serveur. Chacun est regroupé par un DataLoader créé à chaque requête, pour éviter les requêtes N+1 sur les listes.
- Référence : `graphql/dataloaders/`, `00c2944`, `17f0c18`, `f927404`, `fc8bfce`.

### Effacement RGPD en une seule transaction

- Décision : `eraseUserAccount` supprime, anonymise (clé étrangère mise à NULL) et détache les contributions dans une seule transaction. La suppression d'un compte par l'admin passe par la même fonction.
- Référence : `services/rgpd/erasure-service.ts`, `c7665f0`, `97a9bcd`.

### Purge automatique des données (durées de conservation)

- Décision : une tâche quotidienne du back applique les durées annoncées dans les mentions légales. Le journal d'activité est purgé après 13 mois glissants. Un compte sans visite depuis trois ans reçoit un email de préavis 30 jours avant, puis est effacé par `eraseUserAccount`, comme une suppression demandée. La visite est la lecture d'une session valide, enregistrée au plus une fois par jour (`User.lastSeenAt`, non exposée), qui annule aussi un préavis en cours.
- Intention : tenir les engagements publiés. Ils étaient affichés depuis la mise en production sans qu'aucun code ne les applique, écart relevé en septembre 2026 et reporté jusqu'à la fin du palier 2.
- Alternative écartée : reformuler les mentions légales pour conserver le journal tant que le compte existe, au motif qu'il garantit que l'XP n'est accordée qu'une fois. Moins de code, mais une promesse revue à la baisse.
- Effet : le journal ne pouvait plus porter ce qui doit durer. La clé de déduplication de l'XP part dans `xp_grant` ; les compteurs du profil (livres ajoutés et lus, critiques, auteurs, recommandations) sont comptés dans les vraies tables par une query serveur au lieu de compter les actions, ce qui a aussi rendu juste le compteur d'auteurs, que le journal ne renseignait jamais. Le fil d'un lecteur ne remonte plus au-delà de 13 mois. Aucun effacement sans préavis envoyé : un email en échec est retenté le lendemain, et un préavis tardif repousse l'effacement de 30 jours. L'admin n'est jamais concerné ; 50 comptes au plus par passage, pour le quota d'emails. Les comptes existants partent de la date de la migration : aucun effacement possible avant 2029. `xp_grant` dure autant que le compte : il figure à l'export RGPD (`recompensesXp`), et l'effacement d'un compte y retire aussi les clés de vote utile et de like qui portaient son id chez les autres lecteurs.
- Référence : `services/rgpd/retention-policy.ts` (règles, testées), `services/rgpd/retention-service.ts`, `services/rgpd/retention-scheduler.ts`, `utils/current-user.ts`, migrations `1796000000000` à `1798000000000` (index), commits `94e253a` à `f261c7d`.

### Suivi d'erreurs avec PostHog, sans cookie

- Décision : les erreurs serveur (inattendues ou `AppError` de statut 500 et plus, échec de la purge, emails non envoyés, nettoyage Cloudinary après un effacement) et les erreurs du navigateur (rendu React, erreur de route, exceptions et promesses non interceptées) partent au suivi d'erreurs de PostHog, région UE. Les erreurs du client (4xx, validation, session absente) n'y vont pas. Côté navigateur, PostHog est réduit au suivi d'erreurs : ni capture automatique, ni pages vues, ni replay, ni cookie ni stockage local, aucun script externe, et le SDK n'est téléchargé qu'à la première erreur. Les URL envoyées perdent leurs paramètres, qui portent les jetons des liens reçus par email. Aucun identifiant de lecteur n'est transmis.
- Intention : voir les erreurs de production, jusqu'ici visibles seulement dans les logs du conteneur.
- Alternative écartée : Sentry, plus mûr sur les seules erreurs (regroupement, fil des événements, performance). PostHog peut aussi porter plus tard des statistiques d'usage, qui exigeront un consentement.
- Effet : pas de bandeau de cookies, le suivi relevant de l'intérêt légitime. Sans clé (`POSTHOG_KEY`, `VITE_POSTHOG_KEY`), tout est désactivé, en dev comme en tests. La CSP autorise `https://eu.i.posthog.com` en `connect-src`.
- Source maps : les premières piles remontées de prod étaient illisibles (code minifié). PostHog cherchait le `.map` de chaque fichier et recevait `index.html`, renvoyé par nginx en repli du SPA. Les source maps sont maintenant servies avec le build, et PostHog les lit. Alternative écartée : les envoyer à PostHog pendant le build, sans les servir. Cela demandait une clé personnelle en argument de build, et une clé refusée aurait fait échouer le déploiement. Le dépôt étant public, servir les source maps n'expose rien de plus. nginx répond aussi 404 pour tout fichier absent de `/assets/`.
- Référence : `services/monitoring/error-reporting.ts`, `middlewares/format-error.ts`, `lib/errorReporting.ts`, `lib/telemetryPrivacy.ts` (testé).

### Health check HTTP et passage à Express

- Décision : le back passe du serveur standalone d'Apollo à Express (`@as-integrations/express5`), qui seul permet d'ajouter une route. `/health` (HEALTHCHECK Docker du `Dockerfile.prod`) et `/api/health` (via nginx, pour une surveillance externe) répondent 200 si la base répond à un `SELECT 1` en moins de 2 secondes, 503 sinon, avec seulement `{ status }`. Le CORS et la limite de corps de 50 Mo du serveur standalone sont repris à l'identique. Un `SIGTERM` laisse finir les requêtes en cours avant l'arrêt.
- Intention : que Docker Swarm (CapRover) remplace un back qui ne sert plus rien, et pouvoir surveiller la prod de l'extérieur.
- Alternative écartée : un petit serveur HTTP sur un port interne, sans toucher à Apollo. Moins de changement, mais aucune surveillance externe possible.
- Effet : un JSON mal formé ou un corps trop gros reçoit une réponse JSON courte (400, 413) au lieu de la page d'erreur d'Express. Il faut reconstruire l'image de dev (`docker compose up --build`) pour installer les nouvelles dépendances.
- Référence : `src/http-app.ts`, `services/monitoring/health.ts` (testé), `server.ts`, `app/backend/Dockerfile.prod`.

### Logs structurés avec Pino

- Décision : tous les `console.*` du back passent par un logger Pino unique (`utils/logger.ts`) : une ligne JSON par log en préprod et en prod, texte coloré en dev (pino-pretty, dépendance de dev), muet en tests, niveau réglable par `LOG_LEVEL`. Les erreurs passent sous la clé `err` (pile comprise), les champs `password`, `email` et `token` sont masqués par précaution. TypeORM et Apollo écrivent dans le même logger. Seul le script de seed garde `console`, c'est un outil en ligne de commande.
- Intention : des logs filtrables par niveau et par champ, prêts à être envoyés ailleurs.
- Alternative écartée : du texte lisible aussi en prod, plus agréable dans CapRover mais impossible à filtrer.
- Effet : en prod, une requête SQL en échec ou lente n'écrit plus ses paramètres (emails, textes saisis), seulement le SQL paramétré ; ils restent en dev. Les échecs des catalogues externes passent en `warn`, une connexion refusée aussi (ce n'était pas une erreur du serveur).
- Référence : `utils/logger.ts`, `database/config/typeorm-logger.ts` (testé).

### Le fil d'activité réutilise le journal d'XP

- Décision : le fil est construit sur `UserActions`, la table qui journalise déjà chaque gain d'XP. Aucune nouvelle source d'événements n'a été créée.
- Référence : `9d38881`, `graphql/resolvers/user/feed-resolver.ts`.

### Des tests ciblés sur le risque

- Décision : pas d'objectif de couverture. Les tests portent sur ce qui coûte cher en cas de bug (authentification, autorisations, XP, RGPD, logique d'affichage dérivée). La logique pure du front est isolée dans `lib/` pour être testée sans navigateur simulé. Côté back, les accès TypeORM sont simulés, sans base de données.
- Alternative écartée : tests de composants avec jsdom et Testing Library, jugés peu utiles pour leur coût.
- Complément : CI stricte (un avertissement de lint fait échouer le build), branche `main` protégée, un commit n'y arrive qu'après une CI verte sur `test`.
- Référence : `.github/workflows/ci.yml`, `src/test/factories.ts` (back).

### Un titre unique par auteur, plus dans tout le catalogue

- Décision : la contrainte d'unicité de `book.title` devient (`authorId`, `title`). Deux auteurs peuvent avoir chacun leur « Poèmes » ; un même auteur ne peut pas avoir deux fiches du même titre.
- Intention : préparer l'import des bibliothèques Goodreads, qui rencontrera en masse des titres identiques d'auteurs différents.
- Effet ou coût : revenir en arrière échoue si deux auteurs partagent déjà un titre, il faut alors les départager à la main. L'enregistrement d'un livre importé sort du resolver vers un service partagé par l'import unitaire et le futur import CSV.
- Référence : migration `1804000000000`, `services/books/create-imported-book.ts`.

### Import Goodreads : un forfait d'XP, et rien d'existant n'est touché

- Décision : un import de bibliothèque rapporte 100 XP une seule fois par lecteur, et ses livres ne rapportent rien. Le fichier est lu dans le navigateur : critiques, notes privées et étagères ne sont pas envoyées.
- Intention : un nouveau lecteur arrive avec sa bibliothèque au lieu de repartir de zéro, sans fausser le classement.
- Alternative écartée : le barème normal, qui aurait donné jusqu'à 100 XP par livre lu, donc plusieurs dizaines de milliers d'XP pour une grande bibliothèque.
- Détails : un livre lu sans date reste sans date, et une note reprise garde une date ancienne, pour ne gonfler ni le défi ni le bilan de l'année. Reprendre ses notes est un choix explicite, car elles sont publiques. Une entrée ou une critique déjà présente n'est jamais modifiée.
- Livres absents du catalogue : cherchés en tâche de fond, sur Open Library puis Google Books, et créés seulement si l'un des deux les connaît. Une panne ou un quota épuisé laisse le livre en attente au lieu de le déclarer introuvable, dans la limite de trois jours. Google Books est plafonné à 300 appels par jour pour les imports, afin de laisser du budget à la recherche.
- Constat sur un export réel de 13 livres : plus de la moitié sans ISBN. Open Library range ses éditions par œuvre ; le titre du fichier est gardé, et l'ISBN est celui d'une édition du même titre.
- Interface : une seule adresse (`/library/import`) dont l'étape se déduit de l'import en base. On peut fermer la page, ou suivre depuis son téléphone un import lancé sur ordinateur. Les notes ne sont jamais reprises sans un geste, et l'aperçu dit combien deviendront publiques. Quand aucun catalogue ne répond depuis cinq minutes, la page annonce une pause au lieu de laisser croire à un blocage. Les introuvables restent listés 30 jours, chacun avec un lien vers la recherche.
- Référence : migrations `1805000000000` et `1806000000000`, `services/libraryImport/`, `pages/LibraryImport.tsx`.

### La catégorie d'un import : déduite, sinon « Autre »

- Décision : à l'import, les étiquettes de genre d'Open Library et de Google Books désignent un genre s'il en a au moins deux fois plus que le suivant. La catégorie est prise parmi celles que l'admin a créées, jamais créée par l'import. Au moindre doute (genres proches, « Fiction » seul, catégorie absente), le livre reste en « Autre ».
- Raison : les étiquettes d'Open Library sont libres et bruitées (« Dune » porte aussi « Fantasy fiction »). Un livre en « Autre » est signalé comme à compléter, un livre mal classé ne l'est pas.
- Mesure : sur 14 livres réels étiquetés par Open Library, aucun mauvais classement ; 6 classés avec les catégories du seed, 9 avec une liste plus complète, le reste en « Autre ».
- Effet : les livres déjà importés ne changent pas.
- Référence : `services/books/guess-category.ts`.

### Pagination plafonnée par une classe commune

- Décision : toute liste passe par `PaginationInput`, dont `limit` est borné à 100 (`utils/pagination.ts`). Les onglets admin qui lisaient tout le catalogue ont leurs propres queries réservées à l'admin (`adminBooks`, `adminAuthors`). Les comptes et les critiques, qui grandissent avec les lecteurs, sont paginés par le serveur (`adminUsers`, `adminReviews`).
- Intention : un `limit` libre permettait de charger toute une table d'une seule requête. Mettre la borne dans une classe héritée fait de la sécurité le comportement par défaut des futures listes.
- Coût : le sélecteur de favoris cherche désormais côté serveur au lieu de filtrer localement une liste complète.
- Référence : `4e75b7e`, `f39a800`, `25ce7a7`.

### Builds de production figés par le lockfile

- Décision : l'archive envoyée à CapRover est construite par `scripts/caprover-archive.sh`, qui ajoute le `pnpm-lock.yaml` du monorepo au dossier de l'app. Les `Dockerfile.prod` installent en `--frozen-lockfile`.
- Intention : la prod reçoit exactement les versions vérifiées par la CI.
- Alternative écartée : un lockfile par application, qui aurait changé l'installation de tout le workspace et la CI.
- Coût : un `Dockerfile.prod` ne se construit plus qu'à partir de cette archive.
- Référence : `d7c4b06`.

### Une préprod séparée de la prod

- Décision : deux environnements CapRover sur le même VPS, liés chacun à une branche. `test` part en préprod (`staging.nuitdencre.fr`, protégée par mot de passe HTTP, non indexée, base remplie par le seed), `main` part en prod. Un commit n'arrive sur `main` qu'après être passé par la CI de `test`, ce que le ruleset GitHub impose déjà.
- Intention : jusque-là la prod tournait sur `test`, si bien qu'une fonctionnalité en cours, déployée pour l'essayer en ligne, était visible de tous. Les migrations, jouées au boot, ne rencontraient une vraie base qu'en prod.
- Garde-fous : secrets de session distincts, liens des emails vers la préprod (`APP_URL`), images rangées sous un dossier Cloudinary à part (`CLOUDINARY_ROOT_FOLDER`), seed refusé en `NODE_ENV=production` sans `ALLOW_DESTRUCTIVE_SEED`, posée sur la préprod seulement. Les données de prod ne sont jamais copiées en préprod (RGPD).
- Coût : trois conteneurs de plus sur le VPS (RAM), et un passage obligé par la préprod avant chaque mise en prod.
- Effet : à la mise en place, le 2026-12-01, la base de prod a été remise à zéro (base recréée, schéma rejoué par les migrations au boot). Les données accumulées jusque-là n'ont pas été conservées.
- Référence : `docs/staging-setup.md`, `scripts/deploy.sh`.

### Une seule source pour l'utilisateur courant

- Décision : l'utilisateur de la session est résolu une fois par requête (`context.getUser()`, mémoïsé) et lu par `requireUser` / `getCurrentUser` dans les resolvers, par l'authChecker et par les DataLoaders (`utils/current-user.ts`).
- Intention : avant, trois mécanismes coexistaient ; le même champ se comportait différemment selon la query qui l'appelait. Une base fiable pour les futurs endpoints.
- Référence : `a6c89f7`.

### Codes d'erreur plutôt que messages

- Décision : le backend déduit `extensions.code` du statut de l'erreur et masque en production toute erreur inattendue (`middlewares/format-error.ts`). Le front détecte une ressource absente par ce code (`lib/graphqlErrors.ts`).
- Intention : ne plus lier le comportement du front au libellé d'un message, et ne plus exposer de message technique.
- Coût : les toasts de formulaire reconnaissent encore les erreurs par leur message.
- Référence : `f9232d0`, `2f22cfb`.

### Statut « abandonné », discret

- Décision : un livre peut être rangé en « Abandonné » dans la bibliothèque, à côté de « À lire », « En cours », « En pause » et « Lu ». Le statut ne rapporte pas d'XP et n'écrit aucune action : il n'apparaît ni dans le fil ni dans l'activité du profil, seulement dans la bibliothèque.
- Inspiration : le statut « DNF » (did not finish) de StoryGraph et Hardcover.
- Alternative écartée : un indicateur booléen à côté du statut, qui aurait permis des états contradictoires (« En cours » et abandonné à la fois).
- Effet : les « livres terminés » du profil, comptés depuis le journal d'actions, l'excluent sans autre changement ; passer un livre lu en abandonné ne retire pas l'XP déjà gagnée.
- Référence : `app/backend/src/database/migrations/1788000000000-AddAbandonedReadingStatus.ts`.

### Balises spoiler dans les critiques et commentaires

- Décision : un passage entouré de `||…||` est flouté à l'affichage et se dévoile au clic. Un bouton « Spoiler » sous le champ entoure la sélection, pour que la fonctionnalité soit trouvée sans connaître la syntaxe.
- Alternative écartée : la syntaxe seule, rappelée par une ligne d'aide, jugée trop peu découvrable.
- Effet : rien ne change côté serveur, le texte est stocké tel quel ; le découpage se fait côté front en éléments React, sans HTML injecté. L'admin voit le texte brut, marqueurs compris.
- Référence : `app/frontend/src/lib/spoiler.ts`.

### Un classement mensuel des lecteurs

- Décision : une page « Classement » ordonne les lecteurs par XP gagnée ce mois-ci (remise à zéro le 1er, à l'heure de Paris) ou depuis toujours, parmi tous les lecteurs ou parmi ses abonnements. Top 50 avec podium, et le rang du lecteur affiché même hors du top. L'admin n'est pas classé.
- Intention : donner envie de revenir, mettre les lecteurs en compétition et faire voir les lecteurs actifs.
- Alternatives écartées : un classement depuis toujours seul, figé au profit des premiers inscrits ; un classement hebdomadaire en plus, souvent presque vide avec peu de lecteurs.
- Effet : la décision de juin 2026 de ne pas lister les lecteurs (découverte par les critiques seulement) est abandonnée avec la reprise de la roadmap. Le classement est calculé à la lecture en SQL, sans colonne dénormalisée ; l'XP depuis toujours se déduit du niveau (`User.xp` ne garde que l'XP du niveau en cours).
- Référence : `app/backend/src/graphql/resolvers/gamification/leaderboard-resolver.ts`, `app/backend/src/services/grind/total-xp.ts`.

### Un défi de lecture annuel compté sur la date de fin

- Décision : chaque lecteur peut se fixer un nombre de livres à lire dans l'année (entité `ReadingGoal`). La jauge du profil compte les livres « lus » dont la date de fin tombe dans l'année. Passer un livre en « Lu » le date du jour ; un champ « Lu le » (bibliothèque et fiche livre) corrige la date d'une lecture ancienne. Atteindre l'objectif rapporte 10 XP par livre visé (plafond 500), une fois par année.
- Intention : un défi qu'on ne peut pas fausser sans le vouloir. Un nouvel inscrit qui saisit ses lectures passées doit pouvoir les dater pour qu'elles ne comptent pas dans l'année.
- Version abandonnée après essai : un livre ajouté directement comme lu restait sans date et ne comptait pas. Le lecteur qui venait de finir un livre ne voyait pas sa jauge bouger, ce qui passait pour un bug.
- Alternative écartée : compter les actions « livre terminé » de l'année, sans date de lecture. Plus simple, mais la saisie de lectures anciennes gonflait le compteur sans recours, et une relecture ne comptait jamais.
- Effet : le défi suit la visibilité de la bibliothèque (visible des autres seulement si elle est partagée). Au passage, `startedAt` / `finishedAt` sont exposés en chaînes `YYYY-MM-DD` : en `Date`, la moindre requête les demandant aurait échoué.
- Référence : `app/backend/src/services/gamification/reading-goal-service.ts`, migration `1789000000000-AddReadingGoal`.

### Un carnet de lecture par sessions, relectures numérotées

- Décision : chaque lecteur peut noter où il en est dans un livre (entité `ReadingSession` : page atteinte, jour, note facultative, partage note par note). Un numéro de lecture sur l'entrée de bibliothèque (`UserBook.readingNumber`) sépare les relectures : quand un livre terminé repasse en lecture ou à lire, le numéro augmente et les notes de la lecture précédente restent. Passer un livre de « lu » à « en pause » ou « abandonné », ou quitter « lu » le jour même où il a été posé, est traité comme une correction : la date de fin est effacée, le numéro ne change pas. Ce dernier cas a été ajouté après la relecture du code, pour qu'un « lu » coché par erreur ne compte pas comme une relecture. Une lecture terminée reste comptée pour le défi annuel pendant une relecture. Le jour de lecture rapporte 5 XP et une série de 7 jours 50 XP, seulement pour une session datée d'aujourd'hui ou d'hier.
- Intention : donner une raison de revenir sur l'application au quotidien. Le carnet est personnel mais partageable, chaque note l'étant individuellement ; partager une note n'a pas de sens si la bibliothèque n'est pas partagée, une bibliothèque étant moins personnelle qu'un carnet. Les relectures sont rares, mais les notes d'une première lecture doivent rester pour voir ce qu'on avait compris à l'époque ; perdre les dates de l'ancienne lecture n'est pas grave. La saisie se fait surtout sur téléphone, souvent le lendemain, depuis la bibliothèque, en un minimum de gestes ; l'XP et la série sont limitées à aujourd'hui et hier pour décourager l'antidatage.
- Alternatives écartées : recopier la page en cours sur `UserBook` (risque de désynchronisation avec les sessions) ; une entité `Reading` intermédiaire (migration des dates existantes et refonte du défi) ; tout stocker dans `UserActions` (pas de visibilité par session ni de commentaires). Les commentaires sur une session sont reportés au palier 3, avec les notifications.
- Effet : retirer un livre de la bibliothèque efface son carnet, avec un avertissement dès qu'il y a une note. Le texte d'une note n'apparaît jamais dans le fil, seule l'action de partage (0 XP) y figure. Le jour de lecture n'est jamais affiché, il ne sert que de journal d'XP. Les clés d'XP sont des dates (`reading-day:…`, `reading-streak:…`), pas des identifiants de session : supprimer puis ressaisir une session ne redonne rien. L'export RGPD contient le carnet.
- Interface (2026-12-01) : la saisie part de la bibliothèque (« Noter ma page » sur chaque livre en cours) et de la fiche livre (bloc « Ma lecture »), dans une feuille ancrée en bas de l'écran sur téléphone et une modale sur ordinateur. Pour annoncer l'XP gagnée dans le toast de retour, les mutations de séance renvoient l'XP et la longueur de la série (champ `reward`, non stocké) plutôt que de laisser le front la deviner. Le carnet d'un autre lecteur a sa propre page, ouverte depuis le fil ; `userBook(id)` suit pour cela la même règle que sa bibliothèque.
- Référence : `app/backend/src/database/entities/user/reading-session.ts`, `app/backend/src/graphql/resolvers/user/reading-sessions-resolver.ts`, `app/backend/src/services/reading/`, `app/backend/src/utils/visibility.ts`, migration `1791000000000-AddReadingSession`, commits `31703a9` à `8eb7330` ; interface `app/frontend/src/components/sections/reading/`, `app/frontend/src/pages/ReaderCarnet.tsx`, commits `abec626` à `641f127`.

### Des citations publiques par défaut, branchées sur le carnet

- Décision : un lecteur relève un passage d'un livre (entité `Quote` : texte de 1 000 caractères au plus, page facultative, « pour moi seul », « contient un spoiler »). Les autres lecteurs peuvent l'aimer (`QuoteLike`, un par lecteur, anonyme). Une citation est publique par défaut, indépendamment de la confidentialité de la bibliothèque, comme une critique ; « pour moi seul » la réserve à son auteur et à l'admin. Elle est rattachée au livre et à son auteur, pas à une séance ni à un numéro de lecture.
- Intention : servir deux usages à la fois, le recueil personnel pendant la lecture et la vitrine des plus beaux passages sur la fiche du livre (sur le modèle de Babelio), avec le carnet comme porte d'entrée. Pour la roadmap, c'est une deuxième raison de revenir au quotidien et le point faible « découverte » de l'application.
- Alternatives écartées : stocker la citation dans la note d'une séance (la supprimer ferait perdre la citation) ; une table de likes générique pour toutes les entités (clé étrangère impossible, pour un besoin qui n'existe pas encore) ; des citations privées par défaut soumises au partage de la bibliothèque, comme les notes (la vitrine resterait presque vide, les bibliothèques étant privées par défaut) ; des onglets sur la fiche livre (réorganisation de toute la page, chantier à part).
- Effet : 20 XP pour la première citation d'un livre (clé `book:…`), 5 XP par lecteur qui aime (clé `quote:…:liker:…`), deux actions silencieuses ; une troisième action, « citation partagée » (0 XP), alimente le fil avec le texte, synchronisée à chaque modification et retirée quand la citation devient privée, est supprimée ou que son livre disparaît. Passer une citation en privé retire ses likes, pour que le compteur ne révèle rien, sans reprendre l'XP déjà reçue. On ne peut pas aimer sa propre citation ni une citation privée. À l'effacement d'un compte, les citations publiques restent anonymisées, comme les critiques, et les privées partent avec le compte ; l'export RGPD contient toutes les citations. Depuis « Noter ma page », la citation s'ouvre par-dessus la séance, page préremplie, sans perdre la saisie en cours.
- Bug évité pendant le développement : le filtre de visibilité des listes était posé avant un `.where()` de TypeORM, qui remplace les conditions précédentes ; un visiteur aurait vu les citations privées. Le test le reproduit en modélisant ce comportement.
- Référence : `app/backend/src/database/entities/book/quote.ts`, `app/backend/src/graphql/resolvers/book/quotes-resolver.ts`, `app/backend/src/services/quotes/quote-feed-action.ts`, `app/backend/src/utils/visibility.ts`, migration `1793000000000-AddQuotes` ; interface `app/frontend/src/components/sections/quote/`, commits `66e1ac1` à `eca0fd1`.

### Des listes de lecture, pour ranger et pour partager

- Décision : un lecteur regroupe des livres du catalogue dans des listes nommées (entités `BookList` et `BookListItem` : nom de 80 caractères, description facultative, ordre choisi, petit mot facultatif par livre). Une liste peut contenir n'importe quel livre enregistré, qu'il soit ou non dans la bibliothèque du lecteur ; quand il l'est, la liste affiche le statut de lecture de la personne qui regarde, jamais celui de l'auteur de la liste. Une liste neuve est « pour moi seul » ; publique, elle a sa page partageable par lien, figure sur le profil et, à partir de deux livres, sur la fiche des livres qu'elle contient. Les favoris du profil restent à part.
- Intention : servir deux usages à la fois, ranger pour soi et partager ses goûts. C'est le dernier point du palier 2 de la roadmap, absent face aux étagères de Babelio et Hardcover.
- Alternatives écartées : des étiquettes posées sur les livres de la bibliothèque (impossible de ranger un livre qu'on n'a pas, comme une liste « À offrir ») ; les livres d'une liste stockés en JSON (pas de clé étrangère, trous à la suppression d'un livre, recherche des listes d'un livre coûteuse) ; fondre les favoris dans les listes (migration de l'existant pour un concept de moins, la vitrine du profil restant à part).
- Effet : 20 XP une seule fois, pour la première liste publique d'au moins trois livres (action silencieuse) ; une action « liste partagée » (0 XP) alimente le fil tant que la liste est publique et compte au moins trois livres. Plafonds : 50 listes par lecteur, 200 livres par liste. À l'effacement d'un compte, toutes ses listes sont supprimées, publiques comprises : une liste est une collection personnelle, pas une contribution à la page d'un livre comme une critique. L'export RGPD les contient.
- Interface : écrans conçus dans Claude Design avec le design system du projet, puis intégrés avec les composants existants : vue « Listes » de la bibliothèque (cartes en mosaïque des trois premières couvertures), page d'une liste, dialogue « Ajouter à une liste » depuis la fiche et les cartes de la bibliothèque, section du profil, vitrine de la fiche livre, annonce dans le fil. Le propriétaire réordonne avec des flèches plutôt qu'au glisser-déposer, utilisable au pouce et au clavier ; le serveur reçoit l'ordre complet et refuse un ordre périmé.
- Référence : tables `book_list` et `book_list_item` (migration `1794000000000`), `app/backend/src/graphql/resolvers/book/book-lists-resolver.ts`, `app/frontend/src/components/sections/bookList/`.

### Un bilan de l'année en diapositives

- Décision : chaque lecteur a un bilan de son année de lecture, présenté en diapositives plein écran (une statistique par écran, on tape ou on utilise les flèches pour avancer) : livres terminés et pages, mois par mois, premier et dernier livre, jours de lecture et plus longue série du carnet, rayons et auteurs les plus lus, livre le plus long, critique la mieux notée, citation la plus aimée, puis un récapitulatif partageable par lien et par image. Le bilan d'une année ouvre le 1er décembre (heure de Paris), est mis en avant sur le profil en décembre et en janvier, puis reste consultable par année (`/profil/:id/bilan/:année`). Il est visible comme la bibliothèque : par son propriétaire, par l'admin, et par tous, visiteurs sans compte compris, si la bibliothèque est partagée.
- Intention : seul point du palier 3 de la roadmap à faire tout de suite, pertinent en décembre, montrable en démonstration, et qui met en valeur le carnet, le défi, les citations et les listes livrés juste avant.
- Alternatives écartées : une page qui défile en sections, plus simple mais moins marquante ; une règle de visibilité propre au bilan (nouvelle colonne pour une donnée qui dévoile de toute façon la bibliothèque) ; l'image produite par capture du DOM (bibliothèque `html-to-image`) : elle recharge les images par `fetch`, ce que la CSP (`connect-src 'self'`) et le CORS des hébergeurs de couvertures bloquent. L'image est donc dessinée directement sur un canvas, sans couverture ni avatar.
- Effet : tout est calculé à la lecture, sans table ni migration. Les livres de l'année sont ceux dont la date de fin y tombe, comme pour le défi ; les pages sont la somme des nombres de pages de ces livres. Le bilan ne montre ni XP de l'année (le journal est purgé après 13 mois, un bilan archivé mentirait) ni aucune note du carnet : seuls les jours de séance servent. Les citations « pour moi seul » et les listes privées ne sont comptées que pour leur auteur. Pas de défilement automatique, pour laisser chacun lire à son rythme.
- Mise en avant sur le profil : un bandeau en tête de page (variante `celebration` de `Banner`, dorée comme les récompenses mais sans XP), en décembre et en janvier ; le reste de l'année, un simple lien parmi les sections. Il remplace une carte placée entre le défi et les statistiques, qui ressemblait à un bandeau sans en être un et n'avait pas de titre de section comme ses voisines (`profile/YearInReviewEntry.tsx`).
- Refonte du design (décembre 2026, maquette faite dans Claude Design avec le design system du projet) : surtitre et barre de progression communs à toutes les diapositives, toucher à la moitié de l'écran (au lieu du tiers) pour reculer ou avancer, indice clavier sur ordinateur. Une année vide se réduit à un seul écran (« Des pages encore blanches »), sans l'ouverture ; une année d'un seul livre montre ce livre sur la diapositive des livres et saute « le plus long », qui le répéterait. Le défi distingue « tenu » (pourcentage non plafonné), « en cours » tant que l'année n'est pas finie et manqué une fois close, sans reproche. Les plumes sont des monogrammes, pas des portraits : aucune image externe à attendre. La citation qui dévoile l'intrigue est floutée en entier avec un bouton « Révéler » (`shared/spoiler/SpoilerBlock`). Sans feuille de partage de fichiers (ordinateur), l'image se télécharge. Le visiteur sans compte voit l'en-tête du site (connexion, inscription) au lieu d'un voile. Hors décembre et janvier, le profil a une section « Bilans de lecture » avec un lien par année depuis l'inscription.
- Référence : `app/backend/src/services/yearInReview/`, `app/backend/src/graphql/resolvers/user/year-in-review-resolver.ts`, `app/frontend/src/components/sections/yearInReview/`, `app/frontend/src/lib/yearInReview.ts`, commits `ed7fe6c` à `7561208`.

### Des notifications calculées à la lecture

- Décision : le lecteur est prévenu dans l'application de quatre événements qui le concernent : un nouvel abonné, un commentaire sur une de ses critiques, un vote « utile » sur une de ses critiques, un like sur une de ses citations. Ses propres actions ne lui sont jamais notifiées. Votes sur une même critique et likes sur une même citation sont regroupés et restent anonymes, y compris pour le propriétaire (« 4 lecteurs ont aimé votre citation »), comme l'ont toujours promis les likes et les votes ; abonnements et commentaires restent un par un et nommés. Une cloche avec pastille dans la sidebar ouvre un panneau des dernières notifications ; sur mobile, la cloche de l'en-tête mène directement à la page `/notifications`, liste complète par période. Le compteur se rafraîchit par interrogation régulière (polling), pas en temps réel.
- Intention : palier 3 de la roadmap (rétention et social) : montrer au lecteur qui réagit à ce qu'il publie, pour qu'il revienne. Le projet servant de vitrine sans lecteurs réels, la fonctionnalité vise la démonstration (captures pour l'étude de cas, compte du seed pourvu de notifications), pas la tenue d'un volume.
- Alternatives écartées : nommer votants et likeurs pour le seul propriétaire du contenu (meilleures captures, mais revenir sur l'anonymat promis) ; une table `Notification` remplie à chaque événement (lu ou non lu notification par notification, mais écriture dans quatre resolvers, nettoyage à chaque annulation sous peine de notifications fantômes, et une donnée personnelle de plus à exporter, effacer et purger) ; une lecture du journal `user_actions` (purgé après 13 mois, rangé par auteur de l'action et non par destinataire) ; le temps réel par subscription GraphQL, inutile sans lecteurs simultanés. Les commentaires sur les séances du carnet, reportés à ce palier, restent hors de ce chantier : ils feront le leur, après la modération.
- Effet : aucune table. Les notifications sont lues dans les tables sources (abonnements, commentaires, votes utiles, likes), qui ont toutes leur date de création : un désabonnement, un vote retiré ou un commentaire supprimé fait disparaître la notification sans code de nettoyage, et l'export comme l'effacement RGPD n'ont rien de plus à faire. Une seule colonne, `User.notificationsSeenAt` : ce qui est plus récent est « nouveau », et ouvrir le panneau ou la page marque tout comme vu. Pas de lu ou non lu notification par notification, comme la plupart des cloches.
- Détails : « vu » est posé à la date de la notification la plus récente affichée (pas à l'heure de l'appel), pour qu'un événement arrivé entre le chargement et l'ouverture reste nouveau ; la date ne recule jamais. La pastille compte des notifications regroupées, comme les points de la liste. Un passage `||spoiler||` d'un commentaire reste flouté dans la ligne, sans bouton : on le lit sur la fiche. Les requêtes SQL ont été vérifiées sur un vrai Postgres (PGlite), ce que les tests sans base ne pouvaient pas faire : un `ORDER BY id` ambigu y est apparu.
- Référence : `app/backend/src/services/notifications/`, `app/backend/src/graphql/resolvers/user/notifications-resolver.ts`, migration `1802000000000`, `app/frontend/src/components/sections/notification/`, `app/frontend/src/lib/notification.ts`, commits `155e5c2` à `7bf9783`.

### Des recommandations là où l'on se demande quoi lire ensuite

- Décision : trois sections de découverte. Sur la fiche d'un livre, après « Du même auteur », les livres de la même catégorie, sans ceux de l'auteur. Sur la fiche d'un auteur, les auteurs qui écrivent surtout dans la même catégorie (la plus fréquente parmi ses livres). En tête du fil, sur l'onglet des abonnements, les livres que les lecteurs suivis ont recommandés, mis en favori ou notés 4 ou 5, avec les deux plus récents nommés (« Aimé par Élise, Marc et 2 autres »). Partout, pour un lecteur connecté, ce qui n'est pas encore dans sa bibliothèque passe d'abord ; ensuite les mieux reçus (recommandations, puis note moyenne, ou nombre d'abonnements qui aiment le livre). La catégorie « Autre », où arrivent les imports à compléter, ne sert jamais de base de rapprochement.
- Intention : palier 3 de la roadmap. Répondre à « que lire ensuite ? » au moment où la question se pose, en bas d'une fiche ou dans le fil, sur un site qui sert de vitrine.
- Alternatives écartées : un « pour toi » calculé sur les catégories et auteurs lus par le lecteur (vide pour un nouveau compte, et la bibliothèque est privée par défaut) ; une sélection au hasard à chaque visite (instable pour les captures et les tests) ; des champs ajoutés au livre et à l'auteur, chargés avec la fiche (fiche plus lente, et un ordre propre au lecteur rangé dans le cache du livre, périmé après un ajout en bibliothèque) ; des rapprochements précalculés en table (disproportionné pour la taille du catalogue).
- Effet : trois queries (`similarBooks`, `similarAuthors`, `likedByFollowing`), chaque section se charge à part avec son squelette et disparaît quand elle n'a rien à proposer. Aucune table ni donnée personnelle nouvelle : les trois « j'aime » sont déjà publics, et aucune autre donnée de la bibliothèque d'un lecteur n'est lue. Un abonnement qui aime un livre de deux façons compte une fois. Le SQL a été vérifié sur PGlite.
- Référence : `app/backend/src/services/recommendations/`, `app/backend/src/graphql/resolvers/book/recommendations-resolver.ts`, `app/frontend/src/components/sections/recommendation/`, `app/frontend/src/components/sections/shared/DiscoverySection.tsx`.

### Une modération qui masque plutôt qu'elle ne supprime

- Décision : tout ce qu'un lecteur écrit ou dépose peut être signalé : critique, commentaire, citation publique, liste publique, note partagée du carnet, profil (bio, avatar, bannière) et fiche de livre ou d'auteur. Un signalement porte un motif (spam, haine ou harcèlement, contenu sexuel, divulgâchage non signalé, informations erronées pour une fiche, autre avec précision obligatoire). L'admin et le modérateur traitent la file : masquer le contenu, classer sans suite, ou, pour une fiche du catalogue, la corriger puis la marquer corrigée. Masquer un profil peut aussi remplacer le pseudo par « Lecteur-xxxx ». La suppression définitive reste aux outils admin existants ; aucune suspension de compte. Le signaleur est prévenu de la décision (masqué, classé ou corrigé), l'auteur du masquage et de son motif ; le signaleur n'est jamais nommé à l'auteur, et seul l'admin voit qui a signalé.
- Intention : dernier point du palier 3 de la roadmap. Le rôle modérateur, présent depuis le schéma initial, reçoit un usage. Les choix (périmètre, équipe, masquage réversible, retour aux deux lecteurs, noms des signaleurs réservés à l'admin) sont ceux de l'auteur du projet.
- Alternatives écartées : l'admin seul (le rôle modérateur serait resté sans usage) ; la suppression comme réponse à un signalement (sans retour possible) ; la suspension de compte (sessions, emails et RGPD en plus) ; aucun retour aux lecteurs. Côté technique, une table polymorphe des masquages jointe à chaque requête (un `NOT EXISTS` partout, sans clé étrangère) et la suppression douce de TypeORM (qui aurait aussi caché le contenu à son auteur) ont été écartées au profit d'une colonne de masquage sur chaque contenu.
- Effet : une table `report` (cible polymorphe, un seul signalement ouvert par lecteur et par contenu) et deux colonnes, `moderatedAt` et `moderationReason`, sur les critiques, commentaires, citations, listes et sessions du carnet, et leur équivalent sur le compte pour le profil. Un contenu masqué n'est lu que par son auteur, qui voit le motif, et par l'équipe : la règle vit dans `utils/visibility.ts` et s'applique partout où le contenu se lit (fiche, listes, fil, notes moyennes, recommandations, bilan, notifications). Masquer ne supprime rien : lever le masquage fait tout revenir, actions du fil comprises, car elles sont filtrées à la lecture. Signaler un contenu invisible répond « introuvable », comme sa lecture. Les deux notifications sont lues dans les tables, sans table propre : le masquage lu sur le contenu, la décision sur le signalement. Les signalements traités sont supprimés après 13 mois, comme le journal ; ceux d'un compte effacé partent avec lui.
- Détails : un modérateur ne juge ni un contenu de l'admin ni le sien. Toute décision exige un signalement ouvert : la file fait foi. Modifier un contenu masqué ne le démasque pas. Le parcours complet (signalement, masquage, lectures d'un visiteur, de l'autrice et du modérateur, fil, vote, like, notifications, levée) a été vérifié contre le back et sa base de développement.
- File de modération : une ligne par contenu signalé et non par signalement, regroupée en SQL, en trois sections : à traiter (la plus ancienne attente d'abord), masqués (tant que le masquage tient), classés (classés sans suite, fiches corrigées, masquages levés). Chaque ligne porte le contenu entier, les motifs comptés, les précisions et, pour l'admin seul, les signaleurs. Le modérateur voit les lignes qu'il ne peut pas juger (contenu de l'admin ou le sien), sans action possible, plutôt que de les voir disparaître. Un contenu supprimé depuis son signalement reste dans la file et peut être classé. Un compteur des contenus à traiter, par type, alimente la pastille de l'onglet et un bloc du tableau de bord.
- Interface : un drapeau « Signaler » sur chaque contenu d'un autre lecteur (jamais sur le sien ; un visiteur est envoyé vers la connexion), un dialogue qui ne propose que les motifs du type de contenu, et un encart « Masqué par la modération » que seul l'auteur voit, avec le motif. Le panel d'administration s'ouvre au modérateur, qui n'y voit que l'onglet « Signalements » et peut aussi corriger les fiches du catalogue. Chaque décision passe par une confirmation. Maquette faite dans Claude Design.
- Référence : `app/backend/src/services/moderation/`, `app/backend/src/graphql/resolvers/moderation/`, `app/backend/src/utils/visibility.ts`, migration `1803000000000`, `app/frontend/src/components/sections/moderation/`, `app/frontend/src/components/sections/admin/moderation/`, `app/frontend/src/components/hoc/StaffRoute.tsx`, commits `109309b` à `c8d3b4f` (back), `4e937e7` à `1b6f324` (file et interface).

### Pas d'ISBN-10, pas de couverture déposée à la main

- Décision : la colonne `isbn10` est supprimée (migration `1799000000000`), du formulaire comme de la fiche, où la catégorie prend sa place dans les informations complémentaires. La couverture n'entre plus dans la règle « fiche à compléter ». Cette règle n'existe plus qu'au back (`isImportedBookIncomplete`), qui la sert au front dans le champ `isIncomplete` : le front en tenait une copie qui avait divergé (il exigeait une couverture, le back non). Un livre sans couverture reçoit un bouton « Chercher une couverture » (propriétaire ou admin), qui réinterroge Open Library et Google Books par l'ISBN-13.
- Intention : l'ISBN-10 n'est plus attribué depuis 2007. Il est absent des livres récents et rarement trouvable en ligne, alors que la fiche l'affichait « manquant » comme une donnée à compléter. Quand il existe, il se déduit de l'ISBN-13 (préfixe 978) ; pour un ISBN en 979, il n'existe pas.
- Alternatives écartées : l'ISBN-10 calculé à l'affichage, inutile puisqu'aucun livre de la prod n'en avait ; le dépôt d'une couverture par le lecteur, pour les droits sur l'image et la qualité des photos. Sans couverture, la fiche garde sa couverture de repli.
- Effet : la recherche par ISBN-10 reste, convertie en ISBN-13. Un livre qui a déjà sa couverture la garde : rien ne la remplace.
- Référence : `app/backend/src/database/migrations/1799000000000-DropBookIsbn10.ts`, `findBookCover` dans `book-search-resolver.ts`.

### Formats d'édition

- Décision : sept formats (relié, broché, grand format, semi-poche, poche, numérique, livre audio), listés une seule fois côté back (`BOOK_FORMATS`). « Couverture souple » est fusionné dans « broché » (migration `1800000000000`, qui recrée l'enum Postgres : une valeur d'enum ne se retire pas).
- Intention : couvrir les éditions qu'un lecteur possède réellement, numérique compris. Un broché est une couverture souple : les deux valeurs faisaient doublon, et « couverture souple » s'affichait même « Poche ».
- Effet : un livre importé arrive sans format, que le lecteur choisit en complétant la fiche (le bandeau le nomme). Open Library donne un format par ISBN, en texte libre et souvent absent pour les éditions françaises ; Google Books n'en donne pas. Le lire aurait coûté une requête de plus par import et une traduction incertaine : l'import posait jusque-là « broché » d'office, y compris pour des éditions numériques. Les livres déjà importés gardent leur format.
- Référence : `app/backend/src/types/book.ts`, `app/backend/src/database/migrations/1800000000000-BookFormats.ts`.

### Le back sert les règles, le front les affiche

- Décision : plusieurs règles recopiées côté front sont servies par le back. Les champs qui manquent à une fiche livre ou auteur (`missingFields`, nommés dans le bandeau de complétion), les titres et l'XP du niveau suivant (`titleLadder`, `xpForNextLevel`), le barème d'XP (`xpRewards`), et la famille d'une action du fil, avec un filtre appliqué en SQL et une vraie pagination. Le niveau est plafonné à 10, celui du dernier titre ; au-delà, l'XP continue de compter pour le classement.
- Intention : une seule source par règle. La copie front de la complétion des livres avait déjà divergé, et le filtre du fil ne triait que les 20 dernières actions chargées.
- Alternative écartée : des titres au-delà du niveau 10, à créer plus tard si besoin.
- Fiche auteur complète : date de naissance, nationalité et biographie. Le lien Wikipédia en sortait facultatif au formulaire mais comptait dans la règle : un auteur qui n'a pas de page Wikipédia restait incomplet pour toujours. Les liens n'y comptent plus.
- Effet : une requête de plus pour le barème et les titres, mise en cache par Apollo. Restent côté front, testés, les aperçus calculés pendant la saisie (XP du défi, jour de lecture récompensé) et l'ouverture des bilans, que le back revérifie.
- Référence : `services/authors/author-completion.ts`, `services/feed/activity-category.ts`, `graphql/resolvers/gamification/xp-rewards-resolver.ts`.

### Un contrôle de la duplication en CI

- Décision : la CI lance `jscpd` sur le code des deux applications (`pnpm dup:check`, `.jscpd.json`) et échoue si le taux de lignes copiées dépasse le seuil, fixé au taux mesuré à l'installation (0,4 %, abaissé à 0,05 % après le nettoyage du même jour). CLAUDE.md tient en regard un catalogue des briques à réutiliser (dialogues, états vides, chemins, typographie), à consulter avant d'écrire un composant.
- Intention : pendant l'intégration des listes, des blocs recopiés (pieds de dialogue, confirmations, chemins de fiche, en-têtes) ne sont apparus qu'à la relecture demandée par l'auteur. Le contrôle ne dépend plus de cette relecture.
- Alternative écartée : un seuil à zéro, qui aurait imposé de réécrire d'un coup des répétitions anciennes et assumées (inputs de création et de modification, routes).
- Effet : la refonte qui a suivi a ramené le taux de 0,47 % à 0,03 % : confirmation unique, helpers de chemins, classes de base des inputs, comptage générique des DataLoaders, filtres et routes partagés. La seule copie restante est la déstructuration des props commune aux deux vues d'une carte de bibliothèque. Le seuil ne se relève pas ; il baisse après chaque nettoyage.
- Référence : `.jscpd.json`, `.github/workflows/ci.yml`.

### Un design system fondé sur des tokens d'état

- Décision : les styles sont découpés par rôle (`tokens`, `base`, `utilities`, `motion`, `ornaments`, `toast`) et le thème gagne des tokens d'état (`info`, `success`, `warning`, `error`, `reward`), chacun décliné en couleur lisible, texte sur aplat, bordure, voile et fond léger. Bannières, toasts, badges et messages d'erreur lisent ces tokens ; les statuts de lecture ont leur propre jeu, plus doux.
- Intention : des fichiers CSS jugés désordonnés, et aucun token pour ce qui informe l'utilisateur, alors que le Banner avait déjà trouvé le bon langage visuel (voile teinté translucide sur surface sombre).
- Constat de départ : les tokens `destructive` et `success` étaient réglés pour un aplat et tombaient à 3:1 et 2,6:1 en texte sur le fond sombre. Chaque composant recréait donc sa propre teinte lisible (cinq oranges différents), soit plus de 400 couleurs écrites en dur.
- Alternative écartée : reprendre tel quel le découpage d'un autre projet (échelles 50/100 pensées pour un fond clair, échelle d'espacement personnalisée qui oblige à redéfinir les largeurs maximales).
- Effet : les textes d'erreur sont plus clairs (AA atteint), les toasts quittent les couleurs par défaut de Sonner pour l'effet verre du Banner. Les illustrations gardent leurs teintes propres : la fidélité au rendu prime sur la tokenisation.
- Référence : `app/frontend/src/styles/tokens.css`, `app/frontend/src/styles/toast.css`.

### Contrastes au niveau WCAG AA

- Décision : chaque token et chaque texte atténué par opacité a été mesuré sur les surfaces du thème (fond, carte, popover). Le gris de troisième rang `subtle-foreground` est éclairci et n'est plus atténué ; le rouge des boutons destructifs est assombri ; les textes atténués ont un plancher (`primary/65`, `muted-foreground/75`, `foreground/60`) ; la bordure des champs, selects et cases à cocher passe par un nouveau token `input-border` à 3:1 sur le fond comme sur les cartes.
- Intention : vérifier la conformité WCAG des couleurs, l'auteur soupçonnant des contrastes encore insuffisants après la refonte des tokens.
- Constat de départ : les étiquettes des fiches (4,0:1), les textes d'exemple des champs (2,3:1), les indices et compteurs de formulaire, une vingtaine de textes en `muted-foreground/70` (4,1:1) et la bordure des champs (1,3:1, alors que le contour d'un champ doit atteindre 3:1) étaient sous le seuil. Une classe de couleur contenant des espaces n'était jamais appliquée.
- Alternative écartée : éclaircir le token `border` partout. Seuls les champs ont besoin du contour à 3:1 ; les bordures des cartes, décoratives, gardent leur discrétion.
- Effet : les textes lisibles atteignent 4,5:1 et les contours de champs 3:1. Les ornements, icônes décoratives, éléments désactivés et marques posées sur les couvertures factices gardent leur opacité (exemptés par WCAG).
- Référence : `daf3c5c`, `fbfea66`, `c141c05`, `ba02003`, `81209db`, `930600a`.

### Activité publique, bibliothèque privée par défaut

- Décision : l'activité des lecteurs est publique (fil des abonnements, fil global pour découvrir d'autres lecteurs, activité du profil), mais la bibliothèque n'est montrée que si son propriétaire active « Partager ma bibliothèque ». Sans partage, les ajouts et lectures terminées disparaissent des fils et du profil ; critiques, recommandations et favoris restent visibles.
- Intention : un fonctionnement de réseau social où l'on découvre ce que lisent les autres, sans exposer une bibliothèque que personne n'a choisi de montrer.
- Alternative écartée : un réglage par livre (`UserBook.isPublic`), qui existait en base sans interface et n'était respecté nulle part.
- Effet : les comptes existants passent en privé ; la règle s'appliquant à la lecture, basculer le réglage cache ou réaffiche aussi l'activité passée.
- Référence : `937ffc9`, `f5291ba`, `4ed186f`.

### Sessions révocables par version de jeton

- Décision : le JWT contient une version de session (`User.tokenVersion`) comparée à chaque requête ; changer de mot de passe l'incrémente, ce qui déconnecte les autres appareils, et réémet le cookie de l'appareil en cours.
- Le lecteur peut aussi le demander sans changer de mot de passe : « Déconnecter les autres appareils », onglet Sécurité du profil (`logoutOtherSessions`). La session en cours reste ouverte.
- Intention : un jeton volé ne doit pas rester valide après un changement de mot de passe.
- Alternative écartée : une liste noire de jetons, qui demande un stockage partagé pour des jetons valables jusqu'à 30 jours.
- Référence : `fe981ce`.

### « Se souvenir de moi » réellement branché

- Décision : la case « Se souvenir de moi » de la connexion, jusque-là décorative, est envoyée à `login`. Cochée (par défaut), le cookie et le jeton durent 30 jours ; décochée, cookie de session effacé à la fermeture du navigateur et jeton d'un jour, comme avant. La connexion Google garde 30 jours. Le jeton retient ce choix pour que le changement de mot de passe réémette un cookie de même durée.
- Intention : ne plus devoir se reconnecter à chaque fermeture du navigateur.
- Alternative écartée : mémoriser les identifiants côté application. C'est le rôle du gestionnaire de mots de passe du navigateur, aidé par les attributs `autocomplete` ajoutés aux champs de connexion et d'inscription.
- Coût : un jeton vit plus longtemps ; il reste révocable par la version de session.
- Référence : `e7a6ce4`.

### Adresse email prouvée avant toute connexion

- Décision : la connexion par mot de passe est refusée tant que l'adresse n'a pas été confirmée par un lien reçu par email (24 h). Le même mécanisme sert au mot de passe oublié (lien de 60 minutes, qui ferme toutes les sessions). Les liens sont des jetons à usage unique dont seul le hash est stocké. Les formulaires publics répondent de la même façon qu'un compte existe ou non, et n'envoient pas plus d'un mail par minute au même compte. Les adresses jetables sont refusées à l'inscription (liste `mailchecker`).
- Intention : écarter les inscriptions par emails jetables, et fermer une prise de compte : quelqu'un pouvait créer un compte avec l'adresse d'une autre personne, puis garder l'accès par son mot de passe après qu'elle s'y est connectée avec Google. Désormais, une connexion Google sur un compte non vérifié efface son mot de passe et ferme ses sessions.
- Alternative écartée : laisser un compte non vérifié se connecter en lecture seule ; le blocage complet est plus simple et suffit. Pour l'envoi, Resend (meilleure API) et Cloudflare Email Service (bêta, payant, DNS hors Cloudflare) ont été écartés au profit de Brevo, société française qui héberge les données dans l'UE.
- Coût : un service tiers de plus, déclaré comme sous-traitant, et une configuration DNS (SPF, DKIM, DMARC) avant la mise en production. Les comptes existants doivent confirmer leur adresse (base de test, sans vrais utilisateurs).
- Référence : `c4b2155`.

### Défenses en profondeur sur l'API

- Décision : profondeur et largeur des requêtes GraphQL bornées (8 niveaux, 400 champs), ISBN et URL validés avant usage, toute chaîne d'entrée plafonnée, en-têtes de sécurité nginx. La politique de sécurité du contenu (CSP) est d'abord en observation.
- Intention : refuser tôt les requêtes abusives et ne stocker que des données conformes.
- Coût : une CSP mal réglée casserait la connexion Google ou les couvertures ; elle n'est appliquée qu'après vérification.
- Référence : `682bdf0`, `31aef0a`, `75d548c`, `f574fb4`.

### Une checklist pour les futurs endpoints

- Décision : `CLAUDE.md` liste les points à respecter pour tout nouveau resolver (accès, utilisateur courant, propriété, visibilité, exposition des champs, validation, pagination, rate limiting, erreurs, migration et RGPD, tests), chacun renvoyant à une primitive existante. Le formatage Prettier est vérifié en CI après un reformatage unique du code.
- Intention : une base où le chemin sûr est le chemin le plus simple, pour faire évoluer le projet par petites touches sans réintroduire les failles corrigées pendant l'audit.
- Référence : `CLAUDE.md` (section Checklist), `29f9128`.

### Erreurs reconnues par code jusque dans les toasts

- Décision : les toasts d'échec des formulaires reconnaissent l'erreur à son code et non plus à son message.
- Effet : deux toasts qui ne se déclenchaient jamais (message attendu différent de celui du backend) fonctionnent ; renommer un message côté backend ne casse plus l'affichage.
- Référence : `c78d4b0`.

### Accessibilité : des bulles à la place de l'attribut title

- Décision : l'attribut `title` disparaît de l'interface. Un texte coupé (`truncate`, `line-clamp`) reçoit une bulle `TruncatedTooltip` qui ne s'ouvre que s'il est réellement coupé, mesuré à l'ouverture. Un bouton à icône garde son `aria-label` et gagne une bulle. Une information portée par un `title` passe en texte masqué lu par les lecteurs d'écran. Le composant `Tooltip` maison est remplacé par Radix, déjà installé.
- Intention : l'auteur jugeait l'attribut `title` insuffisant pour l'accessibilité. Il n'apparaît ni au clavier ni au toucher, s'affiche tard et sans le style du site.
- Alternative écartée : un observateur de redimensionnement sur chaque texte coupé, pour savoir en continu s'il l'est. Mesurer au survol ou au focus suffit et ne coûte rien sur les longues listes de cartes. Sur écran tactile, aucune bulle : les textes coupés sont presque tous des liens vers une page où ils sont entiers.
- Même passe : focus retenu dans les modales et rendu au déclencheur (seule la modale du dessus réagit à Échap, une citation ouverte depuis une séance ne ferme plus les deux), lien « Aller au contenu », focus sur le contenu à chaque nouvelle page, cartes livre et auteur en vrais liens (le lien de l'auteur était imbriqué dans celui de la carte), erreurs de champ reliées par `aria-describedby`, un titre d'onglet par page, `eslint-plugin-jsx-a11y` en mode strict dans la CI.
- Titres d'onglet : un seul format, « Sujet | Nuit d'Encre », le sujet en premier parce qu'un onglet étroit et un lecteur d'écran donnent d'abord le début (avant : trois formats, dont « Livres disponibles sur Nuit d'Encre »). Livres et Auteurs étant en `noindex`, le changement est sans effet sur le référencement.
- Un cadre unique pour toutes les modales (`DialogFrame`) : confirmations, saisies rapides et édition du profil prennent le voile, la bordure dorée et l'arrondi des modales de favoris. La modale d'édition du profil garde son grain ; ses voile et bordure propres disparaissent.
- Référence : branche `a11y`, `components/UI/Tooltip/`, `hooks/modal/useModalLock.ts`.

### Des squelettes de chargement unifiés

- Décision : toute page qui affiche des données attend derrière un squelette de sa propre mise en page, en fallback de route comme pendant sa requête. Une seule brique : `Skeleton` (fond chaud et reflet doré qui balaie le bloc, comme une lueur de chandelle sur du papier, figé sous mouvement réduit) dans une `SkeletonRegion`, qui annonce le chargement aux lecteurs d'écran et n'apparaît qu'après 200 ms. Ce qui ne dépend d'aucune donnée (titre, sous-titre, recherche du catalogue) reste affiché ; seule la grille s'esquisse, sur la même constante de grille que la page. Le loader plein écran reste aux gardes de route, aux formulaires et au bilan.
- Intention : améliorer la gestion des squelettes et leur design. Trois façons d'attendre cohabitaient (squelettes, loader plein écran, texte « Chargement… », parfois enchaînés sur une même page, comme le profil), avec des gris et des pulsations différents d'un écran à l'autre, et des squelettes recopiés à la main qui divergeaient de leur page (celui de la page Livres a dû être corrigé à part quand la page a été calée en haut).
- Alternatives écartées : garder la pulsation grise, neutre mais étrangère à la direction artistique ; masquer le squelette tant que la réponse n'est pas arrivée sans réserver sa place, qui fait sauter la page.
- Effet : le profil, la bibliothèque et les listes ont leur squelette ; les squelettes écrits à la main (admin, recherche, modales) passent par la brique commune. Le design pourra être repris dans Claude Design sans toucher aux pages.
- Référence : `app/frontend/src/components/UI/skeleton/`, `app/frontend/src/components/sections/shared/CatalogPage.tsx`, `app/frontend/src/styles/utilities.css` (`@utility skeleton`).

## Difficultés rencontrées

### XP gagnée en boucle

- Problème : retirer puis remettre une recommandation, un livre en bibliothèque ou un vote accordait l'XP à chaque fois.
- Découverte : pendant le chantier d'ajout de tests mené avec Claude.
- Solution : la clé `xpKey` et son index unique (`d3aafae`).
- Règle retenue (CLAUDE.md) : toujours dériver la clé d'un identifiant stable, jamais d'une entité supprimable.

### Recherche externe presque toujours en échec

- Problème : Open Library répond souvent en 4 à 8 s, alors que le timeout était de 3 s. Presque toutes les recherches externes étaient abandonnées, et les échecs n'étaient pas journalisés.
- Solution : timeout passé à 8 s, journalisation des échecs, normalisation des ISBN saisis (`ce9eaa9`).

### Import moins riche que son aperçu

- Problème : l'aperçu d'un livre fusionnait Open Library et Google Books champ par champ, mais l'import ne prenait que la première source qui répondait, presque toujours Open Library. Or Open Library ne fournit jamais ni résumé ni nombre de pages : un livre importé arrivait avec le résumé par défaut et 0 page alors que l'aperçu les montrait, et sans couverture quand seule Google Books en avait une.
- Solution : une seule fusion (`mergeIsbnLookup`, `services/books/isbn-lookup.ts`), utilisée par l'aperçu, l'import et la recherche de couverture.
- Suite (2026-12-22) : l'aperçu nomme les catalogues fusionnés (`sources`) au lieu du seul Open Library. Et un résultat de recherche externe n'est plus partagé dans le cache Apollo : identifié par son ISBN, il écrasait l'auteur et la source d'un aperçu déjà consulté, qui changeait ensuite à l'écran.

### Suppression de compte par l'admin qui échouait

- Problème : la suppression par l'admin dupliquait une logique incomplète. Elle oubliait les commentaires et les catégories créées, et échouait sur une contrainte de clé étrangère dès que le compte avait commenté une critique.
- Solution : réutiliser `eraseUserAccount` (`97a9bcd`).

### Export RGPD qui explosait avec la taille de la bibliothèque

- Problème : l'export chargeait toutes les relations du compte en une seule requête jointe, donc livres × critiques × journal. Mesuré sur une base de test : 11,5 s pour 600 livres notés, en croissance quadratique. L'import de bibliothèques entières l'aurait rendu inutilisable.
- Solution : une requête par relation (`relationLoadStrategy: "query"`). Les mêmes 600 livres passent en 0,4 s, 2 000 livres en 3 s.

### Rôle admin inopérant sur les fiches des autres

- Problème : `updateBook` et `updateAuthor` ne cherchaient que parmi les fiches de l'utilisateur connecté. Le contrôle `isOwnerOrAdmin` ne pouvait donc jamais autoriser l'admin.
- Solution : filtrer sur le propriétaire uniquement pour les non-admins (`a1cc6bd`).

### Création d'auteur en concurrence

- Problème : deux créations simultanées du même auteur plantaient ou créaient un doublon (pattern check-then-act).
- Solution : contrainte unique `(firstname, lastname)` et `INSERT ... ON CONFLICT DO NOTHING` suivi d'une relecture (`c68f46d`).

### Cartes cliquables sur le seul titre

- Problème : après le passage des cartes livre et auteur à un lien étendu (pour y loger le lien de l'auteur sans imbriquer de liens), seul le titre ouvrait la fiche. Le pseudo-élément du lien couvre son ancêtre positionné le plus proche : le bloc du bas, en `absolute`, et non la carte.
- Solution : le contenu reste dans le flux (la coque est une colonne flex calée en bas), les fonds passent dessous (`cardLayer`).

### Commentaires tous signés « Lecteur supprimé »

- Problème : depuis l'ajout des commentaires de critiques, leur auteur n'était jamais chargé avec eux ; le front, qui affiche « Lecteur supprimé » quand l'auteur manque (compte effacé), l'affichait sous chaque commentaire. Les tests sans base ne pouvaient pas le voir : relevé pendant la modération, en lisant les commentaires d'une critique sur la base de développement.
- Solution : l'auteur est joint aux commentaires dans les deux requêtes qui les renvoient (`bookReview`, `bookReviews`) ; vérifié sur la base de développement, rouge sans le correctif, vert avec.

### Livre introuvable par son ISBN

- Problème : chercher « 9782290364307 » ne trouvait rien, alors que le même livre apparaissait en cherchant son titre, avec cet ISBN. La recherche externe envoyait le numéro en plein texte aux catalogues, qui ne retrouvent pas un ISBN de façon fiable ainsi. L'aperçu, lui, passait déjà par la recherche exacte.
- Solution : un ISBN complet (10 ou 13 chiffres, tirets tolérés) part en recherche exacte vers chaque catalogue (`isbnAwareSource`, `services/books/external-book-search.ts`, testé), le reste en plein texte.

### Bannière de profil refusée en prod

- Problème : l'envoi d'une bannière de 0,84 Mo échouait en prod et en préprod, pas en dev. Le front envoie l'image en data URL base64 dans la requête GraphQL (+33 %), soit 1,12 Mo, et le nginx du front refuse par défaut tout corps de plus de 1 Mo. Le proxy de Vite, en dev, n'a pas cette limite.
- Choix revu : l'image passe par le back depuis l'abandon de l'upload direct non signé vers Cloudinary (`2724c24`), dont le preset public laissait n'importe qui écrire sur le compte, sans session ni limite. Un upload direct signé (le back signe, le navigateur envoie à Cloudinary) a été écarté : trois étapes à maintenir, un plafond de taille plus difficile à imposer, et un second chemin d'envoi à côté des couvertures et de l'avatar Google, qui passent de toute façon par le back. À l'échelle du site, le gain en charge serveur est négligeable.
- Solution : l'image est réduite et ré-encodée en WebP dans le navigateur avant l'envoi (`prepareImageForUpload`, règle pure `planImageResize` testée : bannière 2400 × 1200, avatar 512 × 512, sans jamais agrandir), ce qui ramène une photo de plusieurs Mo à quelques centaines de Ko. nginx accepte 12 Mo sur `/api`, la borne du back une fois encodée.

### Format effacé dans le formulaire de modification

- Problème : le format d'un livre n'était pas prérempli à la modification. Radix Select recopie sa valeur dans un `<select>` natif caché puis la relit ; juste après le `reset` du formulaire, ses options n'étaient pas encore inscrites et il relisait une valeur vide, qui effaçait le champ.
- Solution : une valeur vide est ignorée (`TypeSelect`), aucune option n'en ayant.

### Page « Erreur inattendue » sur le formulaire de modification

- Problème : en prod, ouvrir le formulaire de modification d'un livre depuis sa fiche affichait parfois la page d'erreur ; un rechargement suffisait. Le suivi d'erreurs a remonté une erreur React #185 (« Maximum update depth exceeded ») levée pendant l'attachement d'une ref. Cause : Radix Select (2.2) composait ses refs avec des fonctions recréées à chaque rendu ; React 19 détache puis rattache une ref dont l'identité change, le `setState` de la ref relance un rendu, qui recrée la ref, et ainsi de suite (bug connu de Radix, corrigé en amont).
- Solution : mise à jour des paquets Radix (Select 2.4, Tooltip 1.4, `radix-ui` 1.8), dont les refs composées sont stables. Aucun test : il faudrait un DOM et les composants Radix réels, hors de la convention de tests du front.

### Politique de mot de passe contournable

- Problème : la règle de robustesse ne s'appliquait qu'à l'inscription. Le changement de mot de passe acceptait n'importe quelle valeur.
- Solution : règle définie une seule fois (`utils/password-policy.ts`) et appliquée aux deux parcours, avec son miroir côté front (`70cc4f6`, `9a20508`).

### Rate limiting contournable

- Problème : l'IP utilisée par le rate limiting était la première valeur de `X-Forwarded-For`, fournie par le client. Changer d'en-tête à chaque requête permettait de tenter des mots de passe sans limite.
- Solution : le nginx du front résout l'IP réelle avec le module realip et réécrit les en-têtes ; le back ne lit plus que `X-Real-IP` (`utils/client-ip.ts`). Vérifié en conteneur : des valeurs falsifiées n'empêchent plus le blocage au onzième essai (`55199b9`).

### Dépendances vulnérables

- Problème : l'audit des dépendances de production relevait 60 vulnérabilités, dont une critique, principalement via Apollo Server 4 arrivé en fin de vie.
- Solution : passage à Apollo Server 5, retrait des paquets inutilisés, montées mineures côté front. Il en reste 10, non exploitables dans l'usage du projet et documentées dans l'audit (`39aa1a2`, `96b59f9`, `d5bb2d7`).

### Codes d'erreur toujours génériques

- Problème : le format d'erreur testait `instanceof AppError` sur l'erreur enveloppée par Apollo, test jamais vrai. Toute erreur métier arrivait au client en `INTERNAL_SERVER_ERROR`, et les pages détail affichaient un 404 pour n'importe quelle panne, faute de code fiable.
- Solution : déballage avec `unwrapResolverError`, code dérivé du statut, détection par code côté front. Découvert en testant l'image de production dans un conteneur (`f9232d0`, `2f22cfb`).

### Modérateurs bloqués

- Problème : la plupart des endpoints exigeaient `@Authorized(Roles.User, Roles.Admin)`, ce qui excluait le rôle modérateur : il ne pouvait ni gérer sa bibliothèque ni critiquer.
- Solution : `@Authorized()` pour « toute session », convention notée dans `CLAUDE.md` (`ff5daa1`).

### Validation des auteurs désactivée par un copier-coller

- Problème : les règles des champs optionnels d'un auteur (biographie, nationalité, liens) étaient conditionnées à un champ de livre, `isbn10`, absent d'un auteur. Elles ne s'exécutaient donc jamais à la création.
- Solution : un décorateur partagé `SkipIfEmpty` pour les champs optionnels, et des liens limités à http(s) (`75d548c`).

### Ce que j'en retiens

- Mener seul (avec Claude) un projet de bout en bout, de la base de données au déploiement, demande de réfléchir à chaque couche, pas seulement aux fonctionnalités.
- La réflexion côté utilisateur, notamment la gamification, fait partie de la conception au même titre que la technique : ce qu'on récompense oriente ce que les utilisateurs font.

## Liens entre les parties

- Import externe → gamification : les fiches importées sont volontairement incomplètes, et l'XP de complétion pousse les utilisateurs à les enrichir.
- Gamification → catalogue : l'XP remplace la saisie manuelle du catalogue par l'auteur du projet.
- XP jamais retirée → déduplication par `xpKey` : la règle produit n'est tenable que grâce à la contrainte en base.
- Journal `UserActions` → fil d'activité et statistiques du profil : la même table sert à l'XP, au fil social et aux compteurs du profil (`lib/profileActivity.ts`).
- Catalogue construit par la communauté → anonymisation à l'effacement : supprimer les contributions d'un compte appauvrirait le catalogue commun.

## Limites et absences assumées

- Pas de notifications, de modération ni de signalement : périmètre MVP volontaire.
- Pas de recherche d'utilisateurs. Les recommandations restent contextuelles (même catégorie, auteurs proches, goûts des abonnements), sans profil de goûts calculé sur l'historique de lecture.
- L'import ne classe un livre que si son genre est net : sinon il arrive en « Autre », à classer à la main.

## État et suite

- Début : 27 mars 2025 (`dc769a4`).
- État en juillet 2026 : projet considéré comme terminé. Toutes les fonctionnalités décrites sont en place, avec une CI (lint, typecheck, tests) et un déploiement CapRover documenté.
- Reprise en novembre 2026 : le projet est poursuivi sur du temps libre, à partir du MVP existant.
- Avant la roadmap, un audit de sécurité et de propreté du code (novembre 2026) pour repartir d'une base saine : rate limiting, pagination, dépendances et builds reproductibles d'abord, puis unification de la résolution de l'utilisateur courant, visibilité des données et convention pour les futurs endpoints.
- Développé avec l'assistance de Claude (Claude Code pour le code, Claude Design pour les maquettes).
- Avant le palier 2 de la roadmap, un complément à l'audit sur l'inscription (novembre 2026) : vérification d'email obligatoire, mot de passe oublié, refus des emails jetables et rattachement Google sécurisé, avec Brevo pour l'envoi. Référence : `6d8dfb5`, `c4b2155`.
- Suite prévue : une roadmap inspirée des applications de lecture existantes (Babelio, Goodreads, StoryGraph, Hardcover). Statut « abandonné » livré en premier (novembre 2026). Balises spoiler, classement mensuel et défi de lecture annuel ensuite. Progression et journal de lecture livrés en décembre 2026, puis les citations. Bilan annuel livré en décembre 2026, puis notifications et recommandations (même catégorie, auteurs proches, goûts des abonnements), et enfin la modération (signalement, masquage, file partagée par l'admin et un modérateur), livrée en décembre 2026. La purge automatique des données RGPD est livrée en décembre 2026. Détail : `docs/2026-05-31-review-technique-et-roadmap.md`.
