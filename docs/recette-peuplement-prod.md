# Recette : peupler la prod pour la démo

But : qu'un recruteur qui ouvre le site (souvent sans compte) voie une application vivante,
pas un catalogue vide. À cocher au fil de l'eau.

## Comptes

- **Ton compte** : le lecteur principal, celui qu'on montre.
- **Un second compte normal** (pas l'admin) : adresse Gmail avec `+demo`, lien de vérification à
  cliquer. Indispensable pour le classement (l'admin en est exclu), et pour voir l'application
  comme un autre lecteur (l'admin passe outre la confidentialité).
- **L'admin** : catégories, bannière, contrôle du tableau de bord.
- **Une fenêtre de navigation privée** : la vue d'un recruteur sans compte.

## 1. Catalogue (admin, puis ton compte)

- [ ] Créer les catégories (admin) : Roman, Policier, Science-Fiction, Fantasy, Essai,
      Classique, BD, Poésie (6 à 8 suffisent).
- [ ] Classer chaque livre importé : la catégorie est le seul champ que l'import ne remplit
      jamais (il arrive en « Autre »). Résumé et pages viennent maintenant d'Open Library ou de
      Google Books ; compléter s'ils manquent. Compléter rapporte 50 XP par livre (à celui qui
      l'a importé).
- [ ] Vérifier le format dans le formulaire de modification (bug connu : il peut ne pas être
      prérempli, à corriger).
- [ ] Livre sans couverture : bouton « Chercher une couverture » en bas de la fiche.
- [ ] Viser 20 à 25 livres, avec quelques auteurs à 2 livres (fiches auteur garnies).
- [ ] Compléter 3 ou 4 fiches auteur (naissance, nationalité, Wikipédia, biographie).

## 2. Ton compte : profil et bibliothèque

- [ ] **Profil, « bibliothèque publique » : à activer.** Privée par défaut ; sans ça, ni
      bilan, ni défi, ni lectures ne sont visibles des autres.
- [ ] Avatar, bannière, bio, 3 à 5 favoris.
- [ ] Une quinzaine de livres sur les 5 statuts, dont une dizaine en « Lu » avec une date
      « Lu le » étalée de janvier à novembre 2026 (c'est ce qui remplit le bilan).
- [ ] Une relecture : un livre lu repassé en « En cours ».
- [ ] Défi 2026 : objectif un peu au-dessus du nombre de livres lus (jauge presque pleine), ou
      juste en dessous (défi atteint, action dans le fil).

## 3. Carnet de lecture

- [ ] Sur 2 ou 3 livres, des séances à des jours différents, quelques notes, dont une partagée.
- [ ] Les séances s'antidatent librement (elles comptent pour le bilan : jours lus, série) ;
      l'XP n'est accordée que pour aujourd'hui ou hier.
- [ ] Si possible 7 jours d'affilée quelque part dans l'année (diapositive « série » du bilan).

## 4. Critiques, citations, listes

- [ ] 4 ou 5 critiques aux notes variées : une de plus de 200 caractères (bonus « détaillée »),
      une avec une balise `||spoiler||`.
- [ ] 2 ou 3 recommandations.
- [ ] 6 à 8 citations sur 4 livres : une marquée spoiler, une « pour moi seul ».
- [ ] 2 listes publiques d'au moins 3 livres (en dessous, pas d'annonce dans le fil), avec un
      mot sur quelques livres, et une liste privée.
- [ ] Mettre au moins 2 mêmes livres dans ces listes : la vitrine de la fiche livre ne montre
      que les listes d'au moins 2 livres.

## 5. Second compte : la vie sociale

- [ ] Se suivre mutuellement.
- [ ] 5 ou 6 livres, 2 critiques dont une sur un livre que tu as aussi critiqué.
- [ ] Voter « utile » sur tes critiques, commenter, liker tes citations ; puis l'inverse.
- [ ] Une liste publique à lui.
- [ ] Résultat attendu : fil vivant, classement à deux, compteurs non nuls.

## 6. Admin

- [ ] Bannière de site : « Le bilan 2026 est disponible ».
- [ ] Tour du tableau de bord et des analytics : rien de vide ni de cassé.

## 7. Vérification en navigation privée (vue recruteur)

- [ ] Accueil (compteurs), catalogue et filtre par catégorie, une fiche livre (critiques,
      citations, vitrine de listes, catégorie dans la notice), une fiche auteur.
- [ ] Ton profil `/profil/<id>`, une liste `/listes/…`, ton bilan `/profil/<id>/bilan/2026`.
- [ ] Sur mobile aussi (375 px).

## Pour le CV

Sans compte, on voit le catalogue, les fiches, le profil, les listes et le bilan. Le fil, le
classement et la bibliothèque demandent de se connecter. Liens à mettre : **le bilan 2026** et
**une liste publique** ; captures du fil et du classement pour le portfolio.
