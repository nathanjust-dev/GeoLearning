# GeoLearning

Application web pour apprendre le traçage en chaudronnerie. L'élève reçoit une pièce cotée et construit lui-même son développé, à la règle et au compas. L'application vérifie, mais ne trace pas à sa place.

Elle vise tous les niveaux, surtout sur ordinateur, et à terme les écoles ayant une filière chaudronnerie ou mécanique.

## Où en est le projet

_Section mise à jour à chaque changement._

**Phase 3, étape 9 (nouvelle interface) faite, à valider par l'essai du porteur du projet.** Les huit étapes de la phase 2 sont faites.

### Fait

- Phase 1 : fonctionnement défini et validé.
- Étapes 1 et 2 : base du projet et calcul géométrique testé.
- Étape 3 : feuille, compas, règle, deux crayons, gomme, annuler, rétablir, zoom.
- Étape 4 : niveau de la médiatrice en mode apprentissage, avec vérification, indices et erreurs expliquées.
- Étape 5 : calcul guidé, calculatrice, case de longueur, règle graduée et équerre, sur un écran d'essai. Traits nets.
- Étape 6 : virole droite en apprentissage, de la lecture des cotes au contour, puis avec de nouvelles cotes. Après essai : ligne de départ donnée, calcul dans la case réponse, compas en ouverture libre, mesure en direct.
- Étape 7 : mode examen pour la médiatrice et la virole, avec bilan par critère et tracé correct superposé.
- Étape 8 : menu du parcours et progression enregistrée dans le navigateur. L'examen s'ouvre après l'apprentissage, et les pièces après la géométrie de base. Bouton pour effacer la progression.
- Phase 3, maquettes : six écrans comparés (`docs/maquettes/phase3.html`), choix faits.
- Étape 9 : menu sombre en bibliothèque, écran de construction clair à trois volets, barre d'icônes, arbre de construction avec barre de reprise, tracé en deux clics, raccourcis, clic droit, accès professeur. Les niveaux à venir sont annoncés « Bientôt ».

### À faire ensuite

1. Recueillir l'avis sur l'étape 9 et les réponses à la série 19 ([questions ouvertes](docs/questions-ouvertes.md)).
2. Après accord, étape 10 : perpendiculaire et parallèle, après lecture d'une source pour chacune.

### Points signalés

- La branche principale `main` s'arrête à l'étape 8 : les corrections suivantes, les maquettes et l'étape 9 sont sur `claude/practical-goldberg-1nxkco`. Toute copie suivante demande l'accord du porteur du projet.
- La progression reste dans le navigateur utilisé. Elle est perdue si l'on efface ses données, et peut l'être si l'on renomme ou déplace le fichier.
- Le code professeur (`CODE_PROFESSEUR` dans `src/parcours.ts`) est provisoire et lisible dans le fichier : ce n'est pas une vraie sécurité.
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

- `src/parcours.ts` : la liste des modules, des sous-modules et des niveaux, et le code professeur
- `src/progression.ts` : la progression enregistrée et les règles de réussite
- `src/geometrie/` : traits, intersections, fusion et gomme, avec leurs tests
- `src/Menu.tsx`, `src/Vignette.tsx` : le menu et ses images
- `src/dessin/` : l'écran de construction, l'arbre, les instruments, les gestes et le zoom
- `src/calcul/` : la calculatrice, le contrôle des résultats et le calcul guidé
- `src/niveaux/` : les exercices, leur vérification, leurs indices et la correction d'examen
