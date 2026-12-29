# Plan de développement

Chaque étape se termine par un arrêt : bilan, essai, questions. La suivante ne commence qu'après accord.

| Étape | Contenu | État |
|---|---|---|
| 1. Base du projet | L'application se lance ; README et tests en place | Validée |
| 2. Calcul géométrique | Points, droites, cercles et intersections, vérifiés par des tests | Validée |
| 3. Feuille et gestes | Compas et règle visibles, tracé au clic maintenu, accrochage, deux crayons, gomme, annuler, zoom | Validée |
| 4. Médiatrice | Premier niveau en apprentissage : vérification, indices, erreurs expliquées | Validée |
| 5. Outils des pièces | Calcul guidé, case de longueur, règle graduée, équerre | Validée |
| 6. Virole droite | Première pièce en apprentissage, puis avec de nouvelles cotes | Validée |
| 7. Mode examen | Bilan et développé correct superposé, pour les deux niveaux | Validée |
| 8. Parcours | Menu, déblocage, progression enregistrée | Validée, corrigée (examen et pièces fermés au départ) |

## Phase 3 : interface et expérience de l'élève

| Étape | Contenu | État |
|---|---|---|
| Maquettes | Trois menus sombres et trois écrans de construction clairs : [maquettes/phase3.html](maquettes/phase3.html) | Choix faits (série 18) |
| 9. Interface | Menu en bibliothèque, trois volets, icônes, arbre, tracé en deux clics, raccourcis | Validée, instruments à refaire (série 19) |
| 10. Outils et droites | Outils de croquis, puis perpendiculaire et parallèle en apprentissage et en examen | Copiée sur `main` ; outils complétés à l'étape 11 (série 20) |
| 11. Thème, outils et angles | Thème sombre partout, nouveaux outils, barre explicite ; bissectrice, report d'angle et 60° en apprentissage et en examen | Validée, copiée sur `main` (série 21) |
| 12. Divisions, cercles et tracés complexes | Fin de la géométrie de base (6 niveaux, dont ceux prévus à l'étape 13), module « Tracés complexes » (66 niveaux), outil Courbe et trait d'axe | Faite, retours traités à l'étape 13 |
| 13. Interface spacieuse | Dessin en plein écran et volets flottants, modèle « À obtenir », cotes tapées au clavier, trait fort non exigé (série 22) | Faite, retours traités à l'étape 14 |
| 14. Cotes, liens et calcul | Cotes modifiables et liées, réduction aux croisements, cotation, calcul pendant le tracé, figure réussie en couleur (série 23) | Faite, conseils validés (série 24) |
| 15. Traits qui suivent | Les traits appuyés sur une cote modifiée se replacent, appui perdu signalé (série 24) | Faite, copiée sur `main` avec les étapes 12 à 14 (série 25), à valider par l'essai |
| Catalogue | Répertoire élargi à 179 pièces, avant d'en créer : [pieces.md](pieces.md) (série 26) | Fait, ordre validé (D134), périmètre à préciser |
| 16. Virole coupée en biais | Première pièce suivante (D20), en apprentissage et en examen | Méthode lue, déroulé proposé (série 27), accord attendu avant de coder |
| Suite | Coudes, piquages, cônes, trémies… dans l'ordre du [catalogue](pieces.md) | Ordre validé (D134) |

La tangente, le centre d'un arc et le raccordement, prévus à part, ont été faits avec l'étape 12. Une source est lue et notée avant de créer chaque niveau.
