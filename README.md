# GeoLearning

Application web pour apprendre le traçage en chaudronnerie. L'élève reçoit une pièce cotée et construit lui-même son développé, à la règle et au compas. L'application vérifie, mais ne trace pas à sa place.

Elle vise tous les niveaux, surtout sur ordinateur, et à terme les écoles ayant une filière chaudronnerie ou mécanique.

## Où en est le projet

_Section mise à jour à chaque changement._

**Phase 2 (développement), étape 5 sur 8 faite, à valider par l'essai du porteur du projet.**

### Fait

- Phase 1 : fonctionnement défini et validé.
- Étapes 1 et 2 : base du projet et calcul géométrique testé.
- Étape 3 : feuille, compas, règle, deux crayons, gomme, annuler, rétablir, zoom.
- Étape 4 : niveau de la médiatrice en mode apprentissage, avec vérification, indices et erreurs expliquées.
- Étape 5 : calcul guidé, calculatrice, case de longueur, règle graduée et équerre, sur un écran d'essai. Traits nets.

### À faire ensuite

1. Recueillir l'avis sur l'étape 5 et les réponses à la série 13 ([questions ouvertes](docs/questions-ouvertes.md)).
2. Après accord, étape 6 : la virole droite en apprentissage.

### Points signalés

- Le projet a été copié sur la branche principale `main` après l'étape 5. Toute copie suivante demande l'accord du porteur du projet.
- L'écran « Essai des outils des pièces » et les deux boutons en haut sont provisoires. Seul le calcul y est vérifié, pas le tracé.
- Le style et l'interface seront revus en phase 3.
- Aucun relecteur du métier n'est identifié : voir les points à confirmer dans [docs/questions-ouvertes.md](docs/questions-ouvertes.md).

## Les documents

| Fichier | Contenu |
|---|---|
| [docs/plan.md](docs/plan.md) | Les étapes de développement et leur état |
| [docs/decisions.md](docs/decisions.md) | Toutes les décisions prises, numérotées |
| [docs/questions-ouvertes.md](docs/questions-ouvertes.md) | Ce qui reste à trancher ou à confirmer |
| [docs/pieces.md](docs/pieces.md) | Le catalogue des pièces |
| [docs/sources.md](docs/sources.md) | Les sources et les méthodes utilisées |
| [CLAUDE.md](CLAUDE.md) | Les consignes lues automatiquement par Claude Code à chaque session |

## Essayer sans rien installer

L'application tient dans un seul fichier, `GeoLearning.html`, fourni à chaque étape. L'enregistrer dans ses documents, puis double-cliquer dessus : il s'ouvre dans le navigateur, même sans connexion.

## Modifier le code

Il faut [Node.js](https://nodejs.org) (version « LTS », 22.12 ou plus récente) et [Git](https://git-scm.com).

```bash
npm install
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Lance l'application, en général sur <http://localhost:5173> |
| `npm test` | Lance les tests automatiques |
| `npm run build` | Vérifie le code et crée le fichier unique `dist/index.html`, à renommer `GeoLearning.html` pour le partager |

- `src/geometrie/` : traits, intersections, fusion et gomme, avec leurs tests
- `src/dessin/` : la feuille, les instruments, les gestes et le zoom
- `src/calcul/` : la calculatrice, le contrôle des résultats et le calcul guidé
- `src/niveaux/` : les exercices, leur vérification et leurs indices
