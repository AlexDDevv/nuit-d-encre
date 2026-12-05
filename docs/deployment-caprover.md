# Déploiement — CapRover

Trois apps CapRover : **db** (Postgres one-click), **back** (Node), **front**
(nginx). Le repo ne contient aucun secret : toutes les valeurs sensibles sont
saisies dans le dashboard CapRover (App Configs → Environmental Variables).

## Vue d'ensemble

- Le **front** (nginx) sert le SPA et proxifie `/api` → **back** en interne
  (même-origine, cookie `SameSite=Strict` préservé).
- Le **back** applique les migrations au démarrage (`DB_MIGRATIONS_RUN`, défaut
  actif) et crée l'admin + seed des titres à chaque boot (idempotent).
- **db** n'est joignable que sur le réseau interne CapRover (jamais exposé).

## Ordre de déploiement

1. **Postgres** : One-Click Apps → PostgreSQL. Noter le nom d'app (ex.
   `nuit-encre-db`), l'utilisateur, le mot de passe et la base choisis.
2. **Back** : créer l'app `nuit-encre-back`, renseigner les variables (ci-dessous),
   puis déployer depuis `app/backend` (`captain-definition` présent). Le backend
   n'expose aucun port HTTP public : il n'est joignable que par le front sur le
   réseau interne CapRover (port 3310).
3. **Front** : créer l'app `nuit-encre-front`, renseigner `BACKEND_URL`, déployer
   depuis `app/frontend`. Activer HTTPS + le domaine. Régler le **Container HTTP
   Port** sur `8080` (App Configs).

Deux environnements, chacun lié à une branche (mise en place de la préprod :
[`staging-setup.md`](./staging-setup.md)) :

| | Prod | Préprod |
|---|---|---|
| Branche | `origin/main` | `origin/test` |
| Apps | `nuit-encre-{front,back,db}` | `staging-nuit-encre-{front,back,db}` |
| Domaine | `nuitdencre.fr` | `staging.nuitdencre.fr` (mot de passe HTTP, `noindex`) |

Déploiement **depuis la racine du repo** (`scripts/deploy.sh`) :

    pnpm deploy:staging          # back puis front, depuis origin/test
    pnpm deploy:staging:back     # ou :front
    pnpm deploy:prod             # back puis front, depuis origin/main
    pnpm deploy:prod:back        # ou :front

Circuit : push sur `test`, CI verte, `deploy:staging` et essais en ligne, puis
`git push origin origin/test:main` (même commit, exigé par le ruleset de
`main`) et `deploy:prod`.

> Ne pas taper `pnpm deploy` : c'est une commande intégrée de pnpm (copie
> d'un paquet du workspace), qui masque tout script du même nom.

> **Pourquoi une archive construite par script ?** Le déploiement par branche
> (`caprover deploy -b`) archive **toute la racine du repo** : CapRover n'y
> trouve pas de `captain-definition`, et le contexte de build ne serait pas le
> dossier de l'app. `scripts/caprover-archive.sh` place le dossier de l'app
> (`git archive <ref>:app/<app>`) **à la racine de l'archive** et y ajoute
> `_workspace/` : le `pnpm-lock.yaml` du monorepo et les manifestes du
> workspace. `Dockerfile.prod` installe avec `pnpm install --frozen-lockfile` :
> la prod reçoit exactement les versions vérifiées par la CI. Seuls les fichiers
> poussés sur la branche de l'environnement partent, récupérés juste avant
> (jamais des commits locaux non poussés, ni `.env` local, ni `node_modules`). Un
> `Dockerfile.prod` construit sans cette archive échoue (`_workspace/` absent).

## Santé du back et surveillance

- Le `Dockerfile.prod` du back déclare un `HEALTHCHECK` sur `/health` : toutes
  les 30 s, 3 échecs de suite (base injoignable ou back bloqué) et Docker Swarm
  remplace le conteneur. Les 90 premières secondes ne comptent pas (migrations).
  L'état est visible dans CapRover (logs de déploiement) ou par
  `docker ps` sur le VPS (`healthy` / `unhealthy`).
- Surveillance externe : `https://nuitdencre.fr/api/health` (et
  `https://staging.nuitdencre.fr/api/health`, derrière le mot de passe HTTP)
  répond `{"status":"ok"}` (200) ou `{"status":"unavailable"}` (503).
- Sondes externes : [Upptime](https://github.com/upptime/upptime) (open source,
  GitHub Actions), dépôt
  [`AlexDDevv/nuit-d-encre-status`](https://github.com/AlexDDevv/nuit-d-encre-status),
  page de statut <https://alexddevv.github.io/nuit-d-encre-status/>. Toutes les
  5 min : `/api/health` (200 et `"status":"ok"` exigés, 5 s maximum) et la page
  d'accueil. Une panne ouvre une issue assignée (email de GitHub), fermée au
  retour. Le secret `GH_PAT` du dépôt est un jeton fine-grained limité à ce
  dépôt (Actions, Contents, Issues, Workflows en écriture) : le renouveler avant
  son expiration, sinon les sondes s'arrêtent sans prévenir.
- Logs du back : une ligne JSON par événement (`level`, `time`, `msg`, champs).
  `LOG_LEVEL=debug` dans les variables de l'app pour un diagnostic ponctuel
  (défaut `info`).

Procédure détaillée d'installation du serveur : voir
[`caprover-setup.md`](./caprover-setup.md).

## Matrice des variables d'environnement

| Variable | Dev (`app/backend/.env`) | Prod (CapRover, app `back`) |
|---|---|---|
| `NODE_ENV` | `development` | `production` |
| `APP_PORT` | `3310` | `3310` |
| `DB_HOST` | `db` | `srv-captain--nuit-encre-db` |
| `DB_PORT` | `5432` | `5432` |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | valeurs locales | valeurs de l'app Postgres CapRover |
| `DB_MIGRATIONS_RUN` | `true` (ou absent) | `true` (ou absent) |
| `JWT_SECRET` | valeur locale | **secret neuf** généré pour la prod |
| `COOKIE_SECRET` | valeur locale | **secret neuf** généré pour la prod |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_USERNAME` | valeurs locales | valeurs de prod (mot de passe fort) |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | valeurs locales | valeurs Cloudinary |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | valeurs du client OAuth de dev | valeurs du client OAuth de prod |
| `GOOGLE_BOOKS_API_KEY` | absente (quota anonyme : Google Books souvent muet, Open Library seul) | clé restreinte à l'IP du VPS (`docs/google-books-setup.md`) |
| `GOOGLE_BOOKS_DAILY_LIMIT` | absente (800) | `700` (la préprod en prend `100` sur la même clé) |
| `BREVO_API_KEY` | absente : les mails s'affichent dans les logs du back | clé API Brevo (**obligatoire** : sans elle, aucun compte ne peut être confirmé) |
| `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME` | inutiles sans clé | expéditeur validé dans Brevo (domaine authentifié SPF/DKIM chez OVH) ; nom par défaut « Nuit d'Encre » |
| `APP_URL` | absente (`http://localhost:5173`) | origine publique du front, sans slash final (liens des emails) |
| `CLOUDINARY_ROOT_FOLDER` | absente | absente en prod ; `staging` en préprod (images rangées sous `staging/`) |
| `SEED_PASSWORD` / `ALLOW_DESTRUCTIVE_SEED` | absentes | **jamais en prod** ; en préprod seulement, pour autoriser le seed (destructif) |
| `POSTHOG_KEY` | absente : suivi d'erreurs désactivé | clé de projet PostHog (région UE, `phc_…`) |

Configuration de Brevo (domaine, DNS OVH, expéditeur, clé API, IP autorisées) :
[`brevo-setup.md`](./brevo-setup.md).

App `front` (CapRover) — les deux se saisissent au même endroit (App Configs →
*Environmental Variables*), mais sont consommées à des moments différents :

| Variable | Valeur | Consommée |
|---|---|---|
| `BACKEND_URL` | `http://srv-captain--nuit-encre-back:3310` (**sans** slash final) | au démarrage du conteneur nginx |
| `VITE_GOOGLE_CLIENT_ID` | Client ID OAuth Google de prod (identifiant public) | **au build** (inlinée dans le bundle) |
| `VITE_APP_ENV` | absente en prod ; `staging` en préprod (bandeau « Préprod ») | **au build** |
| `VITE_POSTHOG_KEY` | clé de projet PostHog, la même que `POSTHOG_KEY` du back | **au build** |
| `POSTHOG_PERSONAL_API_KEY` | clé **personnelle** PostHog (`phx_…`), scope `error_tracking:write` seul, limitée au projet | **au build** : envoi des source maps (piles d'erreurs lisibles). Absente : pas de source maps. Refusée (révoquée, expirée) : le build échoue |
| `POSTHOG_PROJECT_ID` | identifiant numérique du projet PostHog | **au build**, avec la clé ci-dessus |

CapRover passe les variables d'environnement de l'app en `--build-arg` au
`docker build` ; le `Dockerfile.prod` du front les récupère via `ARG`/`ENV`
avant `pnpm build`. Conséquence pratique : **changer `VITE_GOOGLE_CLIENT_ID`
n'a d'effet qu'après un redéploiement**, pas après un simple restart de l'app —
le bundle JS est figé à l'image.

> Oublier cette variable ne casse pas le déploiement : le front se construit et
> se sert normalement, mais le bouton « Continuer avec Google » reçoit un
> `clientId` vide et la connexion Google échoue silencieusement.

> Le Client ID OAuth de prod doit avoir l'URL publique du front déclarée dans
> ses *Origines JavaScript autorisées* (console Google Cloud), sinon Google
> refuse la requête.

> Générer les secrets : `openssl rand -hex 32` pour `JWT_SECRET` et `COOKIE_SECRET`.

## Backups Postgres

Postgres one-click stocke ses données dans un volume CapRover sur le VPS. Backups
à ta charge : dump régulier via cron sur l'hôte, par exemple

    docker exec $(docker ps -qf name=srv-captain--nuit-encre-db) \
      pg_dump -U <user> <db> | gzip > /backups/nuit-encre-$(date +\%F).sql.gz

Planifier ce dump dans le crontab de l'hôte et externaliser les archives.
