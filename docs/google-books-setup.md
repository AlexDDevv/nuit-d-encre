# Clé API Google Books — de zéro, sans jamais payer

Ce guide part d'un compte Google et s'arrête à une clé Google Books utilisée
par le back de prod et de préprod. Les écrans de la console Google Cloud
changent souvent : si un libellé diffère, cherche l'équivalent.

---

## 0. Pourquoi une clé, et pourquoi elle ne coûte rien

- Sans clé, les appels du back tombent dans un quota anonyme partagé entre
  tous les inconnus : Google répond `429 Quota exceeded … Queries per day`
  et seule Open Library alimente les résultats externes.
- L'API Books est gratuite, avec un quota par projet (1 000 requêtes par
  jour par défaut, à vérifier dans l'écran Quotas). **Le projet n'a aucun
  compte de facturation** : Google n'a aucun moyen de prélever quoi que ce
  soit, au pire il répond 429.
- Le back se limite lui-même en dessous du quota (`GOOGLE_BOOKS_DAILY_LIMIT`,
  défaut 800, recherches, aperçus et imports confondus) et cesse d'appeler
  Google pendant une heure après un 429. Open Library prend le relais.

## Noms à utiliser

| Élément | Nom conseillé |
|---|---|
| Projet Google Cloud | `nuit-encre-books` |
| Clé API | `nuit-encre-back-books` |
| Entrée du gestionnaire de mots de passe | `Google Books - nuit-encre-back-books` |

---

## 1. Projet sans facturation

1. Console Google Cloud → sélecteur de projet → **Nouveau projet**
   `nuit-encre-books`.
2. **Facturation** : ne rien associer. Si la console propose un essai gratuit
   ou un compte de facturation, refuser.

✅ *Vérification* : menu **Facturation** du projet → « Ce projet n'est
associé à aucun compte de facturation ».

## 2. Activer l'API Books, et elle seule

**API et services → Bibliothèque** → chercher « Books API » → **Activer**.

## 3. Créer et restreindre la clé

**API et services → Identifiants → Créer des identifiants → Clé API**, puis
modifier la clé :

- **Nom** : `nuit-encre-back-books`.
- **Restrictions relatives aux applications** : *Adresses IP* →
  `<IP du VPS>` (prod et préprod tournent sur le même VPS, donc la même IP).
- **Restrictions relatives aux API** : *Restreindre la clé* → **Books API**
  uniquement.

La clé ne marchera donc pas depuis un poste de dev : c'est voulu, le dev
tourne sans clé.

## 4. Plafond dans la console (facultatif)

**API et services → Books API → Quotas** → « Queries per day » : le
baisser (par exemple à 900) ajoute un plafond côté Google, en plus de celui
du back.

## 5. Variables CapRover

| App | `GOOGLE_BOOKS_API_KEY` | `GOOGLE_BOOKS_DAILY_LIMIT` |
|---|---|---|
| `nuit-encre-back` (prod) | la clé | `700` |
| `staging-nuit-encre-back` (préprod) | la même clé | `100` |

La somme reste sous le quota du projet. Le compteur du back repart de zéro à
chaque redémarrage : c'est la marge sous les 1 000 qui absorbe les
redéploiements.

✅ *Vérification* : une recherche externe sur le site, puis les logs du back.
Aucune ligne `[GoogleBooks] … HTTP 403` (clé ou IP refusée) ni `HTTP 429`
(quota) ; des résultats marqués Google Books apparaissent parmi les
résultats externes.
