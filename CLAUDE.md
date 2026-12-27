# Instructions pour Claude Code

Ce fichier est lu automatiquement au début de chaque session. Il charge aussi :

@README.md
@docs/plan.md
@docs/questions-ouvertes.md
@docs/decisions.md

À lire seulement si besoin : `docs/pieces.md` (catalogue) et `docs/sources.md` (sources).

## Au début d'une session

1. Vérifier avec `git log` que la section « Où en est le projet » du README correspond au dernier commit.
2. Dire en quelques lignes où l'on en est, puis reprendre à la rubrique « À faire ensuite ».

## À chaque changement

Dans le même commit que le changement, mettre à jour :

- `README.md`, section « Où en est le projet » : fait, à faire ensuite, points signalés ;
- `docs/plan.md` : état des étapes ;
- `docs/decisions.md` : toute décision prise, numérotée à la suite (D1, D2…) ;
- `docs/questions-ouvertes.md` : questions posées, réglées ou à confirmer ;
- `docs/sources.md` : toute source consultée ou méthode ajoutée.

## Travailler avec le porteur du projet

- Répondre en français, avec des messages courts et structurés, sur un ton pédagogique, direct et franc. Expliquer simplement les termes techniques.
- Ne rien déduire : au moindre doute, demander. Poser 3 à 5 questions à la fois, avec des options et une recommandation.
- Attendre son accord avant de choisir une technologie, d'ajouter une fonction, de supprimer quelque chose ou de passer à l'étape suivante.
- Après chaque étape : ce qui a été fait, comment le tester, puis les questions.
- Dire quand une idée pose problème, et signaler les points à faire confirmer par un professeur ou un chaudronnier.
- Il ne peut rien installer sur son ordinateur : lui envoyer à chaque étape visible le fichier `dist/index.html`, renommé `GeoLearning.html`.

## Contenu

- L'élève construit lui-même le développé. L'application vérifie, sans tracer à sa place.
- Ne jamais inventer une méthode ou une référence. Noter la source de chaque méthode, et dire si un document n'a pas pu être lu. Si des sources se contredisent, montrer les différences et laisser choisir.
- Textes, figures et exercices originaux : ne rien recopier des ouvrages, ni d'Euclidea (nom, niveaux, textes, visuels).

## Code

- Petites modifications, commits clairs en français.
- Avant chaque commit : `npm test` et `npm run build`. Tester l'exactitude géométrique des tracés et des corrections.
- Essayer aussi les gestes à la souris dans un navigateur, sur le fichier `dist/index.html`.
- L'apparence sera discutée en phase 3 : d'ici là, rester simple et lisible.
