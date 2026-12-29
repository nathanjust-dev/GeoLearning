# GeoLearning

Application web pour apprendre le traçage en chaudronnerie. L'élève reçoit une pièce cotée et construit lui-même son développé, à la règle et au compas. L'application vérifie, mais ne trace pas à sa place.

Elle vise tous les niveaux, surtout sur ordinateur, et à terme les écoles ayant une filière chaudronnerie ou mécanique.

## Où en est le projet

_Section mise à jour à chaque changement._

**Étape 16 (virole coupée en biais) faite, à valider par l'essai du porteur du projet. L'étape 15 attend aussi son avis.**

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
- Étape 9 : menu sombre en bibliothèque, écran de construction clair à trois volets, barre d'icônes, arbre de construction avec barre de reprise, tracé en deux clics, raccourcis, clic droit. Les niveaux à venir sont annoncés « Bientôt ».
- Étape 10, outils : droite, cercle, arc, trait d'équerre, mesurer, longueur imposée et ajuster remplacent le compas, la règle, l'équerre et le crayon dessinés.
- Étape 10, niveaux : perpendiculaire en un point et parallèle passant par un point, en apprentissage et en examen.
- Étape 11, écran : thème bleu de traçage partout, barre avec noms et explications, bandeau des clics attendus.
- Étape 11, outils : point, segment, droite entière, prolonger, effacer et mesure d'angle. Centres des cercles visibles. Gomme retirée.
- Étape 11, niveaux : bissectrice, report d'angle et angle de 60°, en apprentissage et en examen.
- Étape 12, géométrie de base complète : segment en parties égales, cercle en 6 et 12, report de cordes, tangente, centre d'un arc, raccordement.
- Étape 12, module « Tracés complexes » : 66 niveaux en apprentissage et en examen. Angles, triangles, quadrilatères, polygones, tangentes, raccordements, ovales et ellipses, arcs, courbes, proportions.
- Étape 12, outils : Courbe et trait d'axe.
- Étape 13, écran : le dessin occupe tout l'écran, volets flottants repliables, barre d'état en bas, plein écran.
- Étape 13, modèle « À obtenir » : la figure à construire reste visible pendant le tracé, et s'agrandit.
- Étape 13, cotes : après le premier clic, on tape le rayon, le diamètre ou la longueur, puis Entrée ou un clic.
- Étape 13, trait fort : il n'est plus exigé. Le résultat compte dès qu'il est juste.
- Étape 14, cotes : rayon et longueur se changent dans l'arbre ou sur la feuille. Des cotes liées changent ensemble.
- Étape 14, outils : Coter, Lier et Réduire (ne garder que de petits bouts aux croisements).
- Étape 14, calcul : les rayons donnés sont cotés sur la figure, et une cote peut être un calcul, comme `=RO-RQ`.
- Étape 14, réussite : la figure juste passe en orange, comme sur le modèle.
- Étape 15 : quand une cote change, les traits appuyés dessus suivent. Un trait qui perd son appui est signalé en rouge.
- Catalogue : 179 pièces en 13 familles, dont 116 avec une méthode décrite dans une source accessible ([docs/pieces.md](docs/pieces.md)). Aucun code modifié. Ordre validé (D134).
- Étape 16 : virole coupée en biais, en apprentissage et en examen. Cercle divisé en 12, génératrices, longueur divisée, hauteurs projetées à l'équerre ou reportées au compas, puis courbe.

### À faire ensuite

1. Recueillir l'avis sur l'étape 16 et les réponses à la série 28 ([questions ouvertes](docs/questions-ouvertes.md)).
2. Après accord, pièce suivante dans l'ordre du [catalogue](docs/pieces.md) : lire sa méthode et proposer son déroulé avant de coder.

### Points signalés

- **Tous les niveaux et examens sont ouverts pendant le développement.** Remettre `TOUT_OUVERT` à `false` dans `src/parcours.ts` avant de donner l'application à des élèves.
- La branche principale `main` contient les étapes 1 à 15. Le développement continue sur `claude/practical-goldberg-1nxkco`. Toute copie suivante demande l'accord du porteur du projet.
- La progression reste dans le navigateur utilisé. Elle est perdue si l'on efface ses données, et peut l'être si l'on renomme ou déplace le fichier.
- Un trait ne suit que ce qui a été accroché au moment du tracé. Un rayon gardé ou retapé ne suit pas, sauf si l'élève lie les cotes (D129).
- Une fois l'ordre remis, les pièces s'ouvrent après les examens de médiatrice, perpendiculaire et parallèle.
- Virole coupée en biais : les hauteurs sont prises sur la fibre neutre. C'est une déduction de D8, qu'aucune source lue ne traite. L'élève en est averti.
- 32 méthodes sont déduites de sources lues, sans y figurer telles quelles : elles sont à confirmer par un professeur (liste dans [docs/sources.md](docs/sources.md)).
- Catalogue : 63 pièces n'ont pas encore de méthode lue ou accessible, dont toutes les hélices et vis. Il faut un livre français de traçage ou un professeur.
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

- `src/parcours.ts` : la liste des modules, des sous-modules et des niveaux
- `src/progression.ts` : la progression enregistrée et les règles de réussite
- `src/geometrie/` : traits, intersections, fusion, ajustement et prolongement, avec leurs tests
- `src/Menu.tsx`, `src/Vignette.tsx` : le menu et ses images
- `src/dessin/` : l'écran de construction, ses volets, l'arbre, les outils de croquis et le zoom
- `src/dessin/cotes.ts`, `src/dessin/modifier.ts` : les cotes, leurs noms, les liens et la réduction aux croisements
- `src/dessin/suivi.ts` : les appuis notés au tracé, et le recalcul des traits quand une cote change
- `src/calcul/` : la calculatrice, le contrôle des résultats et le calcul guidé
- `src/traces/` : les tracés décrits geste par geste, leur vérification et le contrôle de leur exactitude
- `src/niveaux/developpeBiais.ts`, `src/niveaux/correctionBiais.ts` : la virole coupée en biais, ses étapes et son bilan d'examen
- `src/niveaux/` : les premiers exercices, leur vérification, leurs indices et la correction d'examen
