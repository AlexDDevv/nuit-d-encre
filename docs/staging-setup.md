# Préprod : mise en place (CapRover + DNS)

Ce guide ajoute une préprod à côté de la prod existante, sur le même VPS. Le
repo est déjà prêt (scripts `deploy:staging` / `deploy:prod`, `noindex`,
bandeau « Préprod », garde-fou du seed, dossier Cloudinary séparé) : il ne
reste que la configuration côté serveur. Chaque étape finit par une
vérification.

| | Prod | Préprod |
|---|---|---|
| Branche déployée | `main` | `test` |
| Commande | `pnpm deploy:prod` | `pnpm deploy:staging` |
| Apps CapRover | `nuit-encre-{front,back,db}` | `staging-nuit-encre-{front,back,db}` |
| Domaine | `nuitdencre.fr` | `staging.nuitdencre.fr` |
| Accès | public | mot de passe HTTP (CapRover) |
| Données | réelles | seed de démo |

---

## 0. Vérifier la marge de RAM

La préprod ajoute trois conteneurs : un back Node (200 à 300 Mo), un nginx
(quelques Mo) et un Postgres (100 Mo environ au repos). Les builds, eux,
montent bien plus haut le temps d'un déploiement.

Sur le VPS :

```bash
free -h
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}"
```

✅ *Vérification* : il reste au moins 1 Go de disponible (`available`) avec la
prod en route, et un swap existe (`swapon --show`). Sinon, ajoute le swap décrit
à l'étape 1 de [`caprover-setup.md`](./caprover-setup.md) avant de continuer.

---

## 1. DNS chez OVH

Espace client OVH → **Web Cloud** → **Noms de domaine** → `nuitdencre.fr` →
onglet **Zone DNS** → **Ajouter une entrée** → type **A** :

| Sous-domaine | Cible |
|---|---|
| `staging` | `<IP du VPS>` (la même que l'entrée A de `nuitdencre.fr`) |

TTL par défaut. Ne touche à rien d'autre : les entrées de Brevo (code, DKIM,
DMARC) et le joker `*.captain` restent tels quels.

✅ *Vérification*, depuis ta machine (de quelques minutes à quelques heures) :

```bash
dig +short staging.nuitdencre.fr     # doit répondre l'IP du VPS
```

N'active pas HTTPS à l'étape 5 avant cette réponse : Let's Encrypt échouerait.

> Sans attendre le DNS, la préprod reste joignable sur l'adresse fournie par le
> joker : `https://staging-nuit-encre-front.captain.nuitdencre.fr`. Le `noindex`
> s'y applique aussi (il porte sur tout domaine contenant « staging »).

---

## 2. Base de données

Dashboard → **Apps** → **One-Click Apps/Databases** → *PostgreSQL* :

| Champ | Valeur |
|---|---|
| App Name | `staging-nuit-encre-db` |
| Version | `15` |
| Username / DB name | au choix (par exemple `nuit_encre_staging`) |
| Password | `openssl rand -hex 24`, **différent de la prod** |

Pas de domaine, pas de HTTPS : la base ne doit être joignable qu'en interne.

✅ *Vérification* : l'app est verte, son nom interne est
`srv-captain--staging-nuit-encre-db`.

> Ne pointe jamais la préprod sur la base de prod, même « juste pour voir » :
> les migrations jouées au boot de la préprod modifieraient le schéma de prod.

---

## 3. App back

**Create A New App** → `staging-nuit-encre-back` (sans « Has Persistent Data »).

**App Configs** → *Environmental Variables* (mode « Bulk Edit » pour coller
d'un coup) :

| Variable | Valeur |
|---|---|
| `NODE_ENV` | `production` (cookie `secure`, logs SQL réduits) |
| `APP_PORT` | `3310` |
| `DB_HOST` | `srv-captain--staging-nuit-encre-db` |
| `DB_PORT` | `5432` |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | ceux de l'étape 2 |
| `DB_MIGRATIONS_RUN` | `true` |
| `JWT_SECRET` | `openssl rand -hex 32`, **neuf** |
| `COOKIE_SECRET` | `openssl rand -hex 32`, **neuf** |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_USERNAME` | un admin propre à la préprod |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | les mêmes qu'en prod |
| `CLOUDINARY_ROOT_FOLDER` | `staging` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | les mêmes qu'en prod |
| `GOOGLE_BOOKS_API_KEY` | la même qu'en prod (même VPS, même IP) |
| `GOOGLE_BOOKS_DAILY_LIMIT` | `100` (partage le quota de la prod) |
| `BREVO_API_KEY` | la même qu'en prod |
| `MAIL_FROM_EMAIL` | `no-reply@nuitdencre.fr` |
| `MAIL_FROM_NAME` | `Nuit d'Encre (préprod)` |
| `APP_URL` | `https://staging.nuitdencre.fr` |
| `SEED_PASSWORD` | mot de passe des comptes de démo |
| `ALLOW_DESTRUCTIVE_SEED` | `true` |
| `POSTHOG_KEY` | la même qu'en prod (l'événement porte l'hôte de `APP_URL`) |

Pourquoi ces valeurs :

- **Secrets neufs** : un cookie de session de préprod ne doit jamais être
  accepté par la prod (même `JWT_SECRET` = même signature valide).
- **`APP_URL`** : c'est l'origine des liens des emails. Recopier celle de la
  prod enverrait les liens de vérification de la préprod vers la prod, où le
  jeton n'existe pas.
- **`CLOUDINARY_ROOT_FOLDER`** : les avatars, bannières et couvertures de la
  préprod vont dans `staging/…` au lieu de se mêler à ceux de la prod.
- **Brevo** : la clé est restreinte aux IP du VPS, la préprod tourne sur le
  même, elle passe. Le quota (300 mails par jour) est partagé avec la prod.
- **`ALLOW_DESTRUCTIVE_SEED`** : le seed vide les tables. Il refuse de tourner
  en `NODE_ENV=production` sans cette variable. **Ne la pose jamais sur
  `nuit-encre-back`** : c'est ce qui protège la prod d'une commande lancée dans
  le mauvais conteneur.

Ni domaine ni HTTPS sur le back : seul le front l'appelle, en interne.

---

## 4. App front

**Create A New App** → `staging-nuit-encre-front`.

**App Configs** :

| Variable | Valeur | Lue |
|---|---|---|
| `BACKEND_URL` | `http://srv-captain--staging-nuit-encre-back:3310` (sans slash final) | au démarrage de nginx |
| `VITE_GOOGLE_CLIENT_ID` | le même qu'en prod | au build |
| `VITE_APP_ENV` | `staging` | au build (bandeau « Préprod ») |
| `VITE_POSTHOG_KEY` | la même qu'en prod | au build (erreurs marquées `environment: staging`) |

**Container HTTP Port** : `8080`, puis **Save & Update**.

Les `VITE_*` sont inlinées dans le bundle : une modification n'a d'effet qu'au
prochain déploiement, pas après un simple restart.

---

## 5. Domaine, HTTPS et mot de passe

Toujours sur `staging-nuit-encre-front`, onglet **HTTP Settings** :

1. **Enable HTTPS** sur le domaine par défaut
   (`staging-nuit-encre-front.captain.nuitdencre.fr`), utilisable tout de suite
   grâce au joker `*.captain` ;
2. **Connect New Domain** → `staging.nuitdencre.fr`, puis **Enable HTTPS** sur
   ce domaine (une fois l'étape 1 vérifiée, sinon le certificat échoue) ;
3. coche **Force HTTPS by redirecting all HTTP traffic to HTTPS** ;
4. **Edit HTTP Basic Auth** → un identifiant et un mot de passe à toi ;
5. **Save & Update**.

L'authentification HTTP couvre tout, `/api` compris : le navigateur la redemande
une fois puis la renvoie seul. Un lien d'email ouvert sur un autre appareil
demandera le mot de passe avant d'afficher la page, c'est attendu.

> HTTPS est obligatoire : en `NODE_ENV=production` le cookie de session est
> `secure`, le navigateur le jette sur une connexion en clair et la connexion
> échoue sans message.

---

## 6. Google Cloud

[Console Google Cloud](https://console.cloud.google.com/apis/credentials) →
le client OAuth de prod → **Origines JavaScript autorisées** → **Ajouter un
URI** :

    https://staging.nuitdencre.fr

Enregistrer. La prise en compte prend de 5 minutes à quelques heures. Aucune URI
de redirection à ajouter : la connexion passe par la popup (`postmessage`).

> Un client OAuth séparé pour la préprod serait plus étanche, au prix de deux
> paires d'identifiants à gérer. Partager celui de la prod suffit ici : il ne
> donne accès qu'au profil Google de la personne qui se connecte.

---

## 7. Premier déploiement et données de démo

Depuis la racine du repo, une fois les commits poussés sur `test` et la CI
verte :

```bash
pnpm deploy:staging          # back puis front, depuis origin/test
```

Au premier boot, le back joue toutes les migrations sur la base vide, crée
l'admin et les titres.

Puis le seed. Le conteneur n'a ni ts-node ni sources : on lance la version
compilée, `node dist/scripts/seed-database.js`, de l'une de ces deux façons.

**Sans SSH (dashboard)** : `staging-nuit-encre-back` → **App Configs** →
**Service Update Override**, qui remplace la commande de démarrage :

```yaml
TaskTemplate:
  ContainerSpec:
    Command: ["sh", "-c", "node dist/scripts/seed-database.js && exec node dist/server.js"]
```

**Save & Update**, attendre « ✅ Seed terminé. » puis « Serveur prêt » dans les
logs, puis **remplacer aussitôt l'override** par la commande de l'image et
refaire **Save & Update** :

```yaml
TaskTemplate:
  ContainerSpec:
    Command: ["node", "dist/server.js"]
```

⚠️ **Ne pas vider le champ.** CapRover fusionne l'override dans la définition du
service Swarm : un champ vidé n'envoie plus rien mais ne rétablit pas la
commande d'origine. Le seed reste alors la commande de démarrage, et chaque
conteneur suivant revide les tables avant de démarrer. Vécu le 2026-12-09 :
les nouveaux conteneurs redémarraient en boucle pendant le seed, l'ancien
conteneur continuait de servir un schéma périmé contre la base migrée (erreurs
`isbn10 does not exist`, `Cannot query field "isIncomplete"`), alors que
CapRover affichait le déploiement comme réussi. L'override de la commande du
serveur peut rester en place : il ne fait que répéter le `CMD` du
`Dockerfile.prod`.

Vérifier qu'aucun « Tables métier vidées » n'apparaît au redémarrage suivant.

**En SSH sur le VPS** :

```bash
docker exec -it $(docker ps -qf name=srv-captain--staging-nuit-encre-back) \
  node dist/scripts/seed-database.js
```

La sortie liste les comptes de démo (mot de passe : `SEED_PASSWORD`).

✅ *Vérification* : « ✅ Seed terminé. ». Lancé par erreur sur la prod, le seed
s'arrête avant toute écriture sur « Seed refusé : ALLOW_DESTRUCTIVE_SEED=true
est requis ».

Les données de prod ne sont jamais copiées en préprod : ce sont des données
personnelles (RGPD), la préprod vit du seed.

---

## 8. Vérifier

Dans l'ordre :

1. **Mot de passe HTTP** : `https://staging.nuitdencre.fr` demande l'identifiant
   de l'étape 5.
2. **Bandeau** : « Préprod » s'affiche en haut de la page.
3. **Pas d'indexation** :

   ```bash
   curl -sI -u <id>:<mdp> https://staging.nuitdencre.fr | grep -i robots
   # X-Robots-Tag: noindex, nofollow
   curl -sI https://nuitdencre.fr | grep -i robots
   # (rien : la prod n'est pas concernée)
   ```

4. **Session** : connexion avec un compte du seed, rechargement, toujours
   connecté.
5. **Emails** : « Mot de passe oublié » sur un compte du seed dont tu reçois les
   mails (ou inscris une adresse à toi) : l'expéditeur affiche
   « Nuit d'Encre (préprod) » et le lien mène à `staging.nuitdencre.fr`.
6. **Google** : « Continuer avec Google » fonctionne (sinon, attendre la
   propagation de l'étape 6).
7. **Images** : un changement d'avatar crée l'image sous `staging/users/…` dans
   la médiathèque Cloudinary.

---

## 9. Faire passer la prod sur `main`

La prod garde ses apps et ses variables : seule la branche déployée change.
`main` doit simplement contenir ce qui tourne déjà.

```bash
git fetch origin
git push origin origin/test:main     # même commit, CI déjà verte sur test
pnpm deploy:prod                     # depuis origin/main
```

Rien à ajouter aux variables de la prod (`VITE_APP_ENV`,
`CLOUDINARY_ROOT_FOLDER` et `ALLOW_DESTRUCTIVE_SEED` y restent absentes).

✅ *Vérification* : le site de prod est inchangé, sans bandeau, et
`curl -sI https://nuitdencre.fr | grep -i robots` ne renvoie rien.

---

## Au quotidien

1. Travail sur une branche, puis push sur `test` : la CI tourne.
2. CI verte : `pnpm deploy:staging` (ou `:back` / `:front`), essais en ligne.
3. Satisfait : `git push origin origin/test:main`, puis `pnpm deploy:prod`.

Le ruleset de `main` refuse un commit qui n'est pas passé par la CI de `test` :
on ne peut pas sauter l'étape 1. Une migration est ainsi toujours jouée en
préprod avant de l'être en prod.

Pour repartir d'une préprod propre : relancer le seed (étape 7). Il vide les
tables métier et recrée les comptes de démo.

## Dépannage

| Symptôme | Cause la plus probable |
|---|---|
| Pas de bandeau « Préprod » | `VITE_APP_ENV` saisie après le build : redéployer le front |
| Lien d'email vers la prod ou `localhost` | `APP_URL` du back de préprod absente ou recopiée de la prod |
| Connecté en préprod, la prod ne reconnaît pas la session | Normal : secrets distincts, et le cookie est propre à chaque domaine |
| Seed refusé en préprod | `ALLOW_DESTRUCTIVE_SEED` ou `SEED_PASSWORD` absente sur `staging-nuit-encre-back` |
| Bouton Google sans effet | Origine non ajoutée (étape 6) ou pas encore propagée |
| Build tué (`Killed`) | RAM insuffisante pendant le build : swap (étape 0) |
| `password authentication failed for user "…"` | Identifiants du back différents de ceux de l'app base. Postgres ne lit `POSTGRES_USER` / `POSTGRES_PASSWORD` qu'à la première initialisation de son volume : changés ensuite, ils sont ignorés. Recopier ceux de la base dans le back, ou supprimer l'app base **avec son volume** et la recréer (préprod uniquement) |
| `getaddrinfo ENOTFOUND srv-captain--…-db` | L'app base n'existe pas ou porte un autre nom que `DB_HOST` |
| Avertissement « connexion non sécurisée », connexion impossible | HTTPS non activé (étape 5) : le cookie `secure` est rejeté en HTTP |
