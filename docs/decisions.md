# Décisions

Ce fichier ne contient que ce qui a été décidé par le porteur du projet.
Les points à préciser sont dans [questions-ouvertes.md](questions-ouvertes.md).

## Cadre (demande initiale)

- L'élève construit lui-même le développé ; l'application ne le trace pas à sa place.
- Usage surtout sur ordinateur, pour tous les niveaux, avec les écoles comme cible à terme.
- Deux modes : apprentissage (validation à chaque étape) et examen (correction à la fin).
- Aucun code avant la validation de la phase 1.

## Série 1

| N° | Sujet | Décision |
|---|---|---|
| D1 | Départ de l'exercice | Pour débuter, les vues sont fournies, à l'échelle et cotées. Aux niveaux avancés, l'élève ne reçoit que les cotes et trace aussi les vues. |
| D2 | Report des longueurs | Au compas en priorité. Le clavier sert aux cotes données par l'énoncé (et aux résultats de calcul, voir D3). |
| D3 | Longueurs comme π × diamètre | Un module de calcul est disponible. L'élève entre le résultat dans une case, puis reporte cette longueur à la règle ou au compas, au choix. |
| D4 | Épaisseur | Absente des modules de géométrie de base. Prise en compte dans les modules de pièces. |
| D5 | Documents fournis | Aucun pour l'instant. |

## Série 2

| N° | Sujet | Décision |
|---|---|---|
| D6 | Calculs et formules | L'application fait faire les calculs à l'élève au fur et à mesure du traçage, au moment où ils sont utiles, pour qu'il apprenne les formules en même temps. |
| D7 | Vraie grandeur | Les deux méthodes, construction et calcul, sont présentées. En apprentissage, la construction est imposée ; en examen, la méthode est libre. |
| D8 | Règle d'épaisseur | Pièces cintrées : fibre neutre au milieu de la tôle. Pièces pliées : règle donnée dans l'énoncé. À confirmer par un professeur et à sourcer. |
| D9 | Outils | Outils de base seulement, sans raccourci à débloquer : tout est construit de A à Z et les traits de construction restent visibles. |
| D10 | Rendu et geste | Le tracé doit ressembler à un dessin fait à la main. Le compas est affiché à l'écran ; en maintenant le clic, l'élève trace un petit arc ou le cercle entier. Même principe pour la règle. |
| D11 | Réglage du compas | Deux façons dans le même outil : centre puis point du cercle, ou écartement pris entre deux points ou dans la case, conservé pour les reports suivants. |

## Série 3

| N° | Sujet | Décision |
|---|---|---|
| D12 | Accrochage | Les outils s'accrochent aux points et aux intersections réellement tracées. Deux arcs trop courts pour se croiser ne créent pas de point. |
| D13 | Règle | Non graduée en géométrie de base, graduée dans les modules de pièces. |
| D14 | Équerre | Interdite en géométrie de base, autorisée dans les modules de pièces. L'élève la pose et trace lui-même. |
| D15 | Traits | Deux crayons au choix de l'élève : trait fin pour construire, trait fort pour le contour final. |
| D16 | Formules | Une question fait d'abord réfléchir l'élève, puis la formule est expliquée et il calcule. L'aide diminue ensuite : formule à compléter, puis à retrouver seul. Aucune aide en examen. |

Le geste détaillé du compas et de la règle (D10) sera à valider sur le premier prototype.

## Série 4

| N° | Sujet | Décision |
|---|---|---|
| D17 | Geste raté | « Annuler » illimité et gomme, en apprentissage comme en examen. |
| D18 | Parcours | Géométrie de base, puis vues et vraie grandeur, puis pièces regroupées par méthode de développement (lignes parallèles, lignes rayonnantes, triangulation). Classement à confirmer par une source lue. |
| D19 | Déblocage | Par blocs : ordre libre dans un bloc ; le bloc suivant s'ouvre quand l'essentiel est réussi. |
| D20 | Premières pièces | Virole droite, puis virole coupée en biais. |
| D21 | Tolérance | Écrite dans chaque énoncé et adaptée à la pièce. Départ à ± 1 mm pour la virole droite, valeur à confirmer par un chaudronnier. |

## Série 5

| N° | Sujet | Décision |
|---|---|---|
| D22 | Vérification | On vérifie le résultat, pas la suite des traits : le point doit être au bon endroit et venir de traits réellement construits. Toute méthode juste est acceptée ; un point placé à l'œil est refusé. |
| D23 | Indices | En apprentissage, trois niveaux à la demande : question qui oriente, méthode en mots, geste montré sur un autre exemple. Jamais sur le dessin de l'élève. |
| D24 | Erreurs | L'application montre où est l'erreur et explique la cause probable, sans donner la solution. Si la cause n'est pas reconnue, elle le dit. |
| D25 | Répétition | Cotes fixes au premier essai, puis nouvelles cotes à chaque essai, dans des plages réalistes à confirmer par le métier. |
| D26 | Correction d'examen | Bilan par critère (calcul, construction, cotes, contour) et développé correct superposé à celui de l'élève. Pas de note sur 20 tant qu'un barème n'est pas défini avec un professeur. |

## Série 6

| N° | Sujet | Décision |
|---|---|---|
| D27 | Pièces | Viser toutes les pièces, des plus simples aux plus complexes, à partir de références trouvées en ligne ou dans des livres. |
| D28 | Premier niveau de base | Médiatrice d'un segment. Suivent perpendiculaire, parallèle, bissectrice et divisions. |
| D29 | Échelle | Tôle virtuelle en vraie grandeur, avec zoom et déplacement faciles. |
| D30 | Division en parties égales | Construction géométrique apprise en géométrie de base, puis choix libre dans les pièces entre construction et calcul. |
| D31 | Virole droite | Déroulé validé, voir ci-dessous. Jeu de soudage négligé, et l'énoncé le dit. |

### Déroulé de la virole droite

Exemple : Ø extérieur 205, épaisseur 5, hauteur 150.

1. Lire les vues et repérer les cotes utiles.
2. Trouver le diamètre qui garde sa longueur : 205 − 5 = 200.
3. Calculer la longueur développée : π × 200 = 628,3 mm.
4. Tracer une droite et y reporter 628,3.
5. Élever une perpendiculaire à chaque extrémité.
6. Reporter la hauteur de 150 et fermer le rectangle.
7. Contrôler l'égalité des diagonales, puis repasser le contour en trait fort.

## Série 7 : phase 1 validée

| N° | Sujet | Décision |
|---|---|---|
| D32 | Report de cordes | Un petit niveau fait reporter des cordes et mesurer l'erreur, pour comprendre pourquoi on calcule π × D. |
| D33 | Ouverture d'un bloc | Le bloc suivant s'ouvre quand les niveaux « indispensables » sont réussis. Les autres sont facultatifs. |
| D34 | Ordre du catalogue | Ordre de [pieces.md](pieces.md) retenu en attendant l'avis d'un professeur. |
| D35 | Phase 1 | Validée. Prochaine étape : accord sur le choix technique et le plan, avant tout code. |

## Série 8 : choix techniques

| N° | Sujet | Décision |
|---|---|---|
| D36 | Base technique | TypeScript et React. Vite sert à lancer l'application, Vitest à exécuter les tests. |
| D37 | Dessin | SVG, avec notre propre calcul géométrique. |
| D38 | Progression | Enregistrée dans le navigateur de l'élève, sans compte ni serveur. |
| D39 | Essais | Rien ne peut être installé sur l'ordinateur du porteur du projet. Chaque étape est donc livrée sous forme d'un fichier HTML unique, à ouvrir d'un double-clic. (Remplace le choix initial d'une installation locale.) |
| D40 | Plan | Huit étapes, voir [plan.md](plan.md), avec un arrêt pour validation après chacune. |

## Série 9 : étape 1 validée

| N° | Sujet | Décision |
|---|---|---|
| D41 | Traits superposés | Les morceaux de même crayon qui se recouvrent ou se prolongent exactement se fondent en un seul trait. Les deux crayons restent séparés. |
| D42 | Tangence | Si une droite est vraiment tangente à un cercle, l'accrochage propose le point de contact. |

## Série 10 : étape 2 validée

| N° | Sujet | Décision |
|---|---|---|
| D43 | Pose de la règle | On clique deux points et la règle se place contre eux. On maintient ensuite le clic le long du bord pour tracer. |
| D44 | Placement à l'œil | Permis pour construire (par exemple l'ouverture du compas). Un résultat posé à l'œil est refusé à la correction. |
| D45 | Points d'accrochage | Seulement les points donnés et les croisements, pas le bout des traits. Pour marquer un point, on fait croiser un petit trait. |
| D46 | Gomme | Elle efface seulement le morceau touché. Les données de l'exercice ne s'effacent pas. |

### Gestes réalisés à l'étape 3, à valider par l'essai

- **Compas** : un clic pose la pointe, un deuxième règle l'ouverture, puis clic maintenu en tournant pour tracer. Un simple clic déplace la pointe en gardant l'ouverture.
- **Règle** : deux clics la posent, puis clic maintenu pour tracer. Un simple clic la repose ailleurs. Le crayon s'arrête sur les points proches situés contre la règle.
- **Retour en arrière** : comme un vrai crayon, revenir sur ses pas n'efface pas ce qui est tracé.
- **Vue** : molette pour zoomer, clic droit maintenu ou outil « Déplacer » pour se déplacer.

## Série 11 : étape 3 validée, avec une correction

| N° | Sujet | Décision |
|---|---|---|
| D47 | Trait trop long | Comme un vrai crayon : revenir en arrière ne raccourcit pas le trait. |
| D48 | Rétablir | Bouton « Rétablir » à côté d'« Annuler » (Ctrl + Y). |
| D49 | Vérification | En apprentissage, l'élève demande la vérification avec un bouton « Vérifier ». |
| D50 | Règle | Le trait doit rester visible pendant le tracé : la règle est dessinée sous les traits, avec un léger jour. |

### Médiatrice : ce qui est accepté

- Deux points construits à égale distance de A et de B, quelle que soit la méthode, puis la droite en trait fort traversant AB.
- Précision exigée : 0,001 mm. L'accrochage la garantit, alors qu'un placement à l'œil la manque.
- Les constructions doivent rester sur la feuille : si elles sont gommées, l'étape n'est plus validée.

## Série 12 : étape 4 validée

| N° | Sujet | Décision |
|---|---|---|
| D51 | Suivi du projet | Le README décrit l'avancement et est mis à jour à chaque changement. `CLAUDE.md`, lu automatiquement par Claude Code, le charge au début de chaque session. |
| D52 | Aspect des traits | Traits nets et précis, sans effet « main levée ». Remplace cet aspect de D10 ; les instruments visibles et le tracé au clic maintenu sont conservés. |
| D53 | Style | L'interface sera revue entièrement plus tard (phase 3). |
| D54 | Calculatrice | Intégrée, avec une touche π. L'élève écrit lui-même son calcul. |
| D55 | Arrondi | Résultat demandé au dixième de millimètre. 628 est refusé pour 628,3, avec une explication. |
| D56 | Équerre | On clique deux points d'une droite, puis l'équerre glisse le long de cette droite jusqu'au point choisi. |

### Gestes réalisés à l'étape 5, à valider par l'essai

- **Longueur** : l'élève la tape dans la case, puis choisit « Régler le compas » ou « Repère sur la règle ». Changer la case retire le repère.
- **Règle graduée** : le zéro se place au premier point cliqué. Un clic sur le repère le marque d'un petit trait.
- **Alignement** : la règle et l'équerre s'alignent aussi sur un trait droit déjà tracé, pas seulement sur des points. Le compas, lui, ne s'y accroche pas.
- **Équerre et règle graduée** : absentes du niveau de la médiatrice (D13 et D14).
- **Aide au calcul** : formule expliquée, à compléter, ou sans aide (D16).

## Série 13 : étape 5 validée

| N° | Sujet | Décision |
|---|---|---|
| D57 | Branche principale | Le projet est copié sur `main` après l'étape 5, pour qu'une nouvelle session le retrouve. |
| D58 | Vues de la pièce | Sur la même feuille que le développé, pour y prendre des mesures au compas. |
| D59 | Diagonales | Au choix de l'élève : au compas ou à la règle graduée. Pratique d'atelier à confirmer. |

### Virole droite : réalisé à l'étape 6, à valider par l'essai

- **Étapes** : lire les cotes, calculer la longueur, la reporter, élever les perpendiculaires, reporter la hauteur et fermer, contrôler les diagonales, repasser le contour.
- **Départ** : seul le point A était donné. Remplacé par D60.
- **Tolérance** : ± 1 mm sur les cotes (D21). Les traits doivent passer exactement par les points construits (D22).
- **Diagonales** : deux arcs de même ouverture, ou deux longueurs mesurées, justes à ± 1 mm.
- **Contour** : un trait fort qui dépasse un coin de plus de 1 mm est refusé.
- **Aide au calcul** (D16) : formule expliquée au premier essai, à compléter au deuxième, sans aide ensuite.
- **Nouvelles cotes** : Ø extérieur 120 à 250, épaisseur 2 à 6, hauteur 80 à 200. Plages provisoires, à confirmer par le métier.

## Série 14 : retours sur l'étape 6

| N° | Sujet | Décision |
|---|---|---|
| D60 | Ligne de départ | Une ligne horizontale passant par A est donnée, pour que la figure ne soit pas de travers. L'élève y marque B. Remplace le tracé de la droite à l'étape 4 du déroulé (D31). |
| D61 | Calcul | On calcule et on valide dans la même case, sans copier-coller. Le résultat validé se place seul dans la case « Longueur ». Précise D3 et D54. |
| D62 | Compas | Après une cote saisie, on peut revenir en ouverture libre : bouton « Ouverture libre », ou second clic sur « Régler le compas ». |
| D63 | Mesure en direct | La longueur mesurée par le compas ou la règle s'affiche en bas à droite de la feuille. |

Choix faits en réalisant ces demandes, à valider : la mesure s'affiche aussi avec l'équerre, et elle est absente de la médiatrice, qui se construit sans mesurer (D13).

## Série 15 : étape 6 validée

| N° | Sujet | Décision |
|---|---|---|
| D64 | Diagonales | Contrôle facultatif, avec une phrase qui explique son intérêt en atelier. Complète D59. |
| D65 | Examen : étapes | L'élève ne voit pas la liste des étapes, seulement l'énoncé et la feuille. |
| D66 | Examen : temps | Pas de limite. Le temps passé est affiché dans le bilan. |
| D67 | Examen : mesure | La mesure en direct reste affichée pour les pièces. |
| D68 | Écran d'essai | L'écran « Essai des outils des pièces » est retiré. |
| D69 | Branche principale | L'étape 6 est copiée sur `main`. |

### Examen : réalisé à l'étape 7, à valider par l'essai

- **Déroulement** : écran de règles, tracé sans aide, « Terminer l'examen » avec confirmation, puis bilan. Le dessin est alors verrouillé.
- **Cotes** : nouvelles à chaque examen.
- **Critères de la virole** (D26) : calcul, construction, cotes, contour. Chacun est jugé à part : un mauvais calcul bien reporté laisse la construction et le contour justes.
- **Critères de la médiatrice** : construction, position de la droite, tracé final. Le calcul et les cotes n'y ont pas de sens.
- **Non évalué** : un critère qu'une erreur précédente empêche de juger n'est pas compté faux.
- **Calcul** : écrit par l'élève dans la case prévue. L'application place le résultat dans la case « Longueur » sans dire s'il est juste.
- **Diagonales** : pas demandées ni jugées, puisqu'elles sont facultatives.
- **Quitter un examen en cours** : une confirmation est demandée.

## Série 16 : étape 7 validée

| N° | Sujet | Décision |
|---|---|---|
| D70 | Niveau réussi | Quand un examen est entièrement juste. L'apprentissage n'est pas obligatoire. |
| D71 | Déblocage | Tout reste ouvert tant que le parcours est court. Le déblocage par blocs (D19, D33) est préparé pour plus tard. |
| D72 | Progression | On garde les niveaux réussis, le nombre d'essais et le meilleur bilan. Le dessin en cours n'est pas gardé. |
| D73 | Branche principale | L'étape 7 est copiée sur `main`. |

### Parcours : réalisé à l'étape 8, à valider par l'essai

- **Menu** : premier écran, avec les niveaux rangés par blocs et un bouton par mode. « Menu » permet d'y revenir.
- **Comptage** : un apprentissage compte une fois terminé, un examen une fois rendu. Un examen abandonné ne compte pas.
- **Réussite** : elle reste acquise, même si un examen suivant est moins bon.
- **Navigateur qui refuse d'enregistrer** : le menu le signale, et la progression tient jusqu'à la fermeture de la page.

## Série 17 : étape 8 validée avec corrections, phase 3 ouverte

| N° | Sujet | Décision |
|---|---|---|
| D74 | Examen | Il ne s'ouvre qu'une fois l'apprentissage du niveau terminé. Remplace la seconde phrase de D70. |
| D75 | Ordre des modules | La géométrie de base doit être faite avant toute pièce. Le déblocage est activé. Remplace D71. |
| D76 | Effacer la progression | Un bouton du menu l'efface, après confirmation. |
| D77 | Branche principale | L'étape 8 est copiée sur `main`. |
| D78 | Interface de construction | Proche d'un logiciel comme SolidWorks : barre d'outils en haut avec tous les outils, petites icônes au lieu de gros boutons, arbre de construction sur le côté pour revenir sur un tracé et en créer de nouveaux. |
| D79 | Thème | Sombre pour le menu, clair pendant la construction. |
| D80 | Menu | Style application ou jeu : un module « Géométrie de base », puis un module « Pièces », chacun avec des sous-modules. |

Les icônes et les visuels restent originaux : on s'inspire de l'organisation de SolidWorks, sans reprendre ses icônes ni son nom.

## Série 18 : choix de l'interface

| N° | Sujet | Décision |
|---|---|---|
| D81 | Menu | Maquette « Bibliothèque » : modules et sous-modules à gauche, niveaux en grandes vignettes à droite. |
| D82 | Couleurs du menu | Bleu de traçage. |
| D83 | Images du menu | Les traits de construction n'y apparaissent pas, seulement la figure de départ et le résultat. Lecture de la demande à confirmer (série 19). |
| D84 | Ouverture des pièces | Seuls les niveaux indispensables de la géométrie sont exigés. Liste à choisir. Précise D75. |
| D85 | Accès professeur | Un code ouvre tous les niveaux jusqu'à la fermeture de la page. Ce n'est pas une vraie sécurité. |
| D86 | Style jeu | Discret : coches, avancement et petites animations. Ni étoiles ni sons. |
| D87 | Écran de construction | Maquette « Trois volets » : outils en haut, arbre à gauche, consigne à droite. |
| D88 | Arbre | On peut revenir à une étape, insérer, supprimer, cacher ou renommer un trait. Les traits suivants ne sont pas recalculés. |
| D89 | Gestes | Clic maintenu, ou un clic au début et un clic à la fin. Complète D10 et D43. |
| D90 | Raccourcis | Molette pour zoomer, molette enfoncée pour déplacer, clic droit pour un petit menu, Échap pour lâcher, une lettre par outil. |
| D91 | Arbre en examen | Noms neutres (« Trait 3 »), que l'élève peut changer. |
| D92 | Écrans | Au moins 1366 × 768. |
| D93 | Ordre | L'interface d'abord, puis les nouveaux niveaux. |
| D94 | Sous-modules de géométrie | Droites, Angles, Divisions, Cercles et raccordements, avec trois niveaux chacun. Ordre à confirmer par un professeur. |

### Interface : réalisé à l'étape 9, à valider par l'essai

- **Outil « Sélection »** : ajouté, car lâcher un outil demande un état sans outil. Il sert à choisir un trait.
- **Barre de reprise** : les traits placés dessous ne sont ni affichés, ni vérifiés. L'examen le signale avant de rendre.
- **Trait caché** : il compte toujours dans la vérification, mais les outils ne s'y accrochent plus.
- **Traits fondus** (D41) : chaque geste garde sa ligne dans l'arbre, même si les traits se fondent sur la feuille.
- **Clic contre la règle ou l'équerre** : il commence un trait. Pour reposer la règle, cliquer ailleurs ou faire Échap.
- **Clic sur le cercle du compas** : il commence un arc, sauf sur un point construit, où il déplace la pointe.
- **Géométrie de base** : l'arbre n'affiche pas les rayons, puisqu'on y construit sans mesurer (D13).
- **Calculatrice** : elle reste dans le volet de droite, au moment du calcul, et non dans la barre d'outils.

## Série 19 : étape 9 validée, outils à refaire

| N° | Sujet | Décision |
|---|---|---|
| D95 | Outils | Aspect technique, inspiré des fonctions de SolidWorks : outils Droite, Cercle et Arc à la place du compas, de la règle, de l'équerre et du crayon dessinés, jugés enfantins. Remplace les instruments visibles de D10, D43, D50, D52 et D56. |
| D96 | Accrochage | Le curseur dit pourquoi il s'accroche : « Point », « Sur le trait », « Aligné », « À 90° ». Choix fait en réalisant D95, à valider. |
| D97 | Longueur imposée | Un cadenas impose la longueur de la case au trait ou au rayon suivant. En géométrie de base, il garde seulement un rayon, comme un compas resté ouvert (D11, D13). À valider. |
| D98 | Ajuster | Retire la partie d'un trait comprise entre deux croisements. La gomme est conservée. À valider. |
| D99 | Accès professeur | Retiré pour l'instant. Suspend D85. |
| D100 | Images du menu | Traits de construction cachés : confirmé (D83). |
| D101 | Niveaux indispensables | Médiatrice, perpendiculaire, parallèle, segment en parties égales, cercle en 6 et 12. À confirmer par un professeur. Précise D84. |
| D102 | Branche principale | L'étape 9 est copiée sur `main`. |

### Outils et droites : réalisé à l'étape 10, à valider par l'essai

- **Droite** : un clic au départ, un clic à l'arrivée. Pour dépasser un point sans dévier, on le survole puis on continue.
- **Cercle** : centre, puis un point du cercle. **Arc** : centre, début, fin ; un tour complet donne le cercle entier. Revenir en arrière raccourcit le trait tant qu'il n'est pas terminé, ce qui remplace D47.
- **Clic maintenu** : il marche toujours (D89).
- **Trait d'équerre** (pièces seulement, D14) : on désigne le trait de référence, puis on trace. Rien n'est tracé à la place de l'élève.
- **Longueur imposée à une droite** : un petit trait fin marque le bout, pour créer le croisement (D45).
- **Mesurer** : deux points, une cote. En géométrie de base, l'écartement est pris sans afficher de valeur.
- **Aucun outil « parallèle »** : comme la perpendiculaire en géométrie de base, elle se construit (D9).
- **Perpendiculaire et parallèle** : toute méthode exacte est acceptée (D22), pas seulement celle des indices.

## Série 20 : thème, outils et suite

| N° | Sujet | Décision |
|---|---|---|
| D103 | Outil Point | Marque un repère auquel les outils s'accrochent. Il ne prouve aucune construction : un résultat posé dessus à l'œil reste refusé (D22, D44). |
| D104 | Segment et Droite | Deux outils : le segment va d'un point à l'autre, la droite traverse toute la feuille. Choix fait en réalisant la demande « plus d'outils », à valider. |
| D105 | Centres | Le centre des cercles et des arcs tracés est visible, et on peut s'y accrocher. |
| D106 | Prolonger | Allonge ou raccourcit un trait par un bout, sans le dévier. Choix fait en réalisant la demande « plus d'outils », à valider. |
| D107 | Thème | Bleu de traçage sombre sur toute l'application, feuille comprise. Remplace D79. |
| D108 | Barre d'outils | Le nom est écrit sous chaque icône et l'aide s'affiche au survol. Sous la barre, un bandeau montre les clics attendus. |
| D109 | Gomme | Retirée. Ajuster retire une partie d'un trait, Effacer le retire en entier. Remplace la gomme de D17 et D46, et complète D98. |
| D110 | Parallèle | La méthode du losange est gardée dans les indices. Les autres méthodes exactes restent acceptées. |
| D111 | Accès | Tous les niveaux et examens sont ouverts pendant le développement. Suspend D74 et D75, à remettre avant de donner l'application à des élèves (`TOUT_OUVERT` dans `src/parcours.ts`). |
| D112 | Branche principale | L'étape 10 est copiée sur `main`. |

### Thème, outils et angles : réalisé à l'étape 11, à valider par l'essai

- **Mesurer un angle** : pour les pièces seulement, car la géométrie de base se fait sans mesurer (D13).
- **Couleurs** : données en blanc, constructions en bleu clair, résultat en orange, accrochage en vert, centres et repères en bleu vif.
- **Zoom** : ses boutons sont dans le coin de la feuille, pour libérer la barre d'outils.
- **Bissectrice, report d'angle, angle de 60°** : toute méthode exacte est acceptée (D22). Pour le report et les 60°, les deux côtés de la demi-droite sont acceptés.
- **Niveaux indispensables** : ces trois niveaux n'en font pas partie (D101).
- **Outils non ajoutés** : parallèle, symétrie, décalage et rectangle, qui construiraient à la place de l'élève (D9).

## Série 21 : étape 11 validée, beaucoup plus de tracés

| N° | Sujet | Décision |
|---|---|---|
| D113 | Aspect | Thème, noms des outils et bandeau des clics validés. |
| D114 | Trait d'axe | Troisième type de trait, en trait mixte, pour les axes et les centres. |
| D115 | Noms des points | Écrits seulement si l'élève les nomme. |
| D116 | Tracés complexes | Au moins 50 constructions en plus de la géométrie de base. Lecture de la demande : des niveaux où l'élève construit lui-même (D9), et non des formes toutes faites. |
| D117 | Branche principale | L'étape 11 est copiée sur `main`. |

### Tracés : réalisé à l'étape 12, à valider par l'essai

- **Module « Tracés complexes »** : 66 niveaux en 10 familles, en apprentissage et en examen. Ils sont facultatifs et n'ouvrent aucune pièce. L'équerre, la mesure et la longueur imposée y sont permises.
- **Géométrie de base** : segment en parties égales, cercle en 6 et 12, report de cordes, tangente, centre d'un arc et raccordement. Toujours au compas et à la règle (D13, D14).
- **Outil Courbe** : trace une courbe régulière par les points cliqués. L'élève construit d'abord chaque point. Absent de la géométrie de base.
- **Vérification** : toute méthode exacte est acceptée (D22). Si le résultat final est juste, les étapes le sont aussi. Une courbe doit passer par tous les points construits.
- **Sources** : affichées à la fin de chaque niveau, avec « à confirmer par un professeur » si la méthode est déduite.
- **Code** : chaque tracé est décrit une seule fois (`src/traces/`). La vérification, les indices, l'exemple animé, la correction et l'image du menu en découlent.
- **Bandeau des clics** : toujours sur une ligne, pour que la feuille ne bouge plus sous la souris.

## Série 22 : retours sur l'étape 12

| N° | Sujet | Décision |
|---|---|---|
| D118 | Trait fort | Repasser le résultat n'est plus demandé. Il est accepté quel que soit le type de trait, même s'il dépasse, et un côté déjà donné n'est pas à retracer. Le trait fort reste disponible. Remplace D15 en partie, et retire le contour de D26 et de l'étape 7 de D31. |
| D119 | Visuel du but | La figure à obtenir reste visible pendant tout le travail. |
| D120 | Écran | Feuille la plus grande possible, dans l'esprit de SolidWorks : les volets ne doivent plus écraser le dessin. Remplace D87 en partie. |
| D121 | Cote au clavier | Après le premier clic, on tape le rayon du cercle ou la longueur du segment, avant le deuxième clic. Complète D97. |

### Interface spacieuse : réalisé à l'étape 13, à valider par l'essai

- **Modèle « À obtenir »** : une autre figure, avec d'autres dimensions, sans traits de construction. En apprentissage, les points de l'étape sont en vert. En examen, le résultat seul. Un clic l'agrandit.
- **Volets** : ils flottent sur le dessin et se replient. L'arbre est replié au départ. « Vérifier » rouvre la consigne.
- **Barres** : menu et mode dans la barre d'outils, clics attendus et mesure dans une barre en bas, bouton plein écran.
- **Cote** : Entrée ou un clic valide, Échap l'efface, Tab passe du rayon au diamètre. Marche aussi pour l'arc et le trait d'équerre, et avec les chiffres du haut d'un clavier français, sans Maj.
- **Géométrie de base** : la cote tapée y est permise, ce qui assouplit D13 et D97.
- **Raccourcis 1, 2 et 3** des types de trait : supprimés, car les chiffres servent aux cotes.
- **Examen** : critère « Contour » retiré pour la virole, « Tracé final » pour les autres niveaux.

## Série 23 : les fonctions d'abord

| N° | Sujet | Décision |
|---|---|---|
| D122 | Cotes modifiables | Dans l'arbre, on change le rayon de chaque cercle et la longueur de chaque segment. Remplace, pour la géométrie de base, l'absence de rayon dans l'arbre. |
| D123 | Cotes liées | On peut lier des cotes, comme dans SolidWorks : changer l'une change les autres. |
| D124 | Petits bouts | On peut ne garder d'un cercle ou d'un trait que de petits bouts, aux croisements. |
| D125 | Cotation et calcul | Les rayons donnés sont cotés sur la figure, et le calcul se fait directement pendant le tracé. |
| D126 | Réussite | À la fin, la figure juste se met en couleur, comme sur le modèle. |
| D127 | Ordre | Les fonctions d'abord : la première pièce suivante et la copie sur `main` attendent. |

### Cotes, liens et calcul : réalisé à l'étape 14, à valider par l'essai

- **Changer une cote** : clic sur sa valeur dans l'arbre, ou outil « Coter » (K) sur la feuille. Le centre du cercle ou le départ du segment ne bouge pas.
- **Lier** (U) : le premier trait cliqué garde sa cote, les suivants la prennent. Un maillon l'indique dans l'arbre, et un clic dessus délie. Un trait étiré ou raccourci à la main quitte le lien.
- **Réduire** (N) : un clic sur un croisement y réduit d'abord les cercles, un second clic les traits droits. Le trait complet reste en pointillé tant que l'outil est actif. Clic droit : « Rendre le trait entier ».
- **Suivi** : si une cote change, les petits bouts suivent leur croisement. Les autres traits ne sont pas recalculés (D88).
- **Noms des cotes** : RO pour le cercle de centre O, AB pour un segment, R3 ou L4 pour les traits de l'élève. On tape `=RO-RQ`, ou on clique les traits pendant le calcul. L'application calcule, mais l'élève choisit l'opération.
- **Géométrie de base** : ni rayons donnés affichés, ni noms de cotes, puisqu'on y construit sans mesurer (D13).
- **Arc donné sans son centre** : il n'est pas coté, car la flèche montrerait le centre à trouver.
- **Examen** : la figure passe en orange si tout est juste. Sinon, le tracé correct reste en vert.

## Série 24 : conseils suivis après l'étape 14

| N° | Sujet | Décision |
|---|---|---|
| D128 | Traits qui suivent | Quand une cote change, les traits appuyés dessus suivent, comme dans SolidWorks. Remplace la dernière phrase de D88. |
| D129 | Lien automatique | Non : deux cercles tracés avec le même rayon gardé ne sont pas liés d'office. L'élève décide de lier. |
| D130 | Cotes en géométrie de base | Les rayons et les longueurs restent affichés dans l'arbre, pour pouvoir les changer. |
| D131 | Examen | Les rayons donnés et le calcul avec les noms de cotes y restent disponibles. |

### Traits qui suivent : réalisé à l'étape 15, à valider par l'essai

- **Appuis** : au moment du tracé, l'application note où l'élève s'est accroché : point donné, croisement, centre, trait, équerre, ouverture prise entre deux points. Quand une cote change, chaque trait se replace sur les mêmes appuis. Rien de nouveau n'est tracé (D9).
- **Ce qui ne bouge pas** : un point placé à l'œil, et une cote tapée, gardée ou imposée à partir d'une valeur.
- **Appui perdu** : si le croisement n'existe plus, par exemple quand deux cercles ne se coupent plus, le trait reste à sa place, en rouge, avec un « ! » dans l'arbre. Il se replace si le croisement revient.
- **Arc ou trait trop court** : il s'allonge juste assez pour garder un croisement dont dépend un autre trait.
- **Ouverture reportée** : prise avec « Écartement » ou « Mesurer » entre deux points, elle suit ces deux points. Ce n'est pas un lien entre deux cercles (D129).

## Série 25 : après l'étape 15

| N° | Sujet | Décision |
|---|---|---|
| D132 | Branche principale | Les étapes 12 à 15 sont copiées sur `main`. |

## Série 26 : le catalogue avant les pièces

| N° | Sujet | Décision |
|---|---|---|
| D133 | Catalogue | Avant de créer de nouvelles pièces, en répertorier le plus possible, des piquages de base aux réalisations complexes, à partir de nombreuses sources. Voir [pieces.md](pieces.md). Complète D27. |
| D134 | Ordre des pièces | Celui proposé en fin de [catalogue](pieces.md) est validé, en commençant par la virole coupée en biais. Niveaux de difficulté toujours à confirmer par un professeur. Remplace l'ordre de D34. |

## Série 27 : virole coupée en biais

| N° | Sujet | Décision |
|---|---|---|
| D135 | Déroulé | Huit étapes, voir ci-dessous, en apprentissage puis en examen. Tolérance de ± 1 mm. |
| D136 | Report des hauteurs | À l'équerre depuis la vue, ou au compas et à la cote : les deux sont acceptés. Le développé est placé en face de la vue de face, sur la même base. |
| D137 | Joint | Imposé sur la génératrice la plus courte, pour une soudure plus courte. |
| D138 | Division en 12 | Faite par l'élève, sur le cercle de fibre neutre. |

### Déroulé de la virole coupée en biais

Exemple : Ø extérieur 205, épaisseur 5, grande hauteur 200, petite hauteur 100.

1. Lire les vues et repérer les cotes utiles.
2. Calculer la longueur développée : π × 200 = 628,3.
3. Tracer le cercle de fibre neutre sur la vue de dessus et le diviser en 12.
4. Remonter chaque point sur la vue de face, jusqu'à la coupe.
5. Reporter 628,3 sur la ligne de départ et la diviser en 12.
6. Élever une perpendiculaire à chaque division, soit 13.
7. Reporter la hauteur de chaque génératrice.
8. Relier les 13 points avec l'outil Courbe.

### Virole coupée en biais : réalisé à l'étape 16, à valider par l'essai

- **Vues** : la petite hauteur est à droite, côté développé. Les traits d'équerre partent ainsi de la coupe sans traverser la vue.
- **Cercle** : une moitié divisée suffit, l'autre donne les mêmes hauteurs.
- **Numéros** : l'application les écrit sur chaque vue une fois l'étape réussie. La génératrice 1 est la plus courte. En examen, ils n'apparaissent qu'au bilan.
- **Division de la longueur** : au calcul, avec « / 12 » dans la case « Longueur », ou par construction (D30). Le report des cordes du cercle est refusé et expliqué.
- **Méthode libre** (D22) : si le développé final est juste, les étapes précédentes le sont aussi.
- **Côté** : le développé se trace au-dessus de la ligne, en face de la vue.
- **Examen** : quatre critères, calcul, construction, cotes et courbe. Une mauvaise longueur bien divisée laisse la construction et la courbe justes.
- **Nouvelles cotes** : Ø extérieur 120 à 250, épaisseur 2 à 6, petite hauteur 60 à 120, et 80 à 140 de plus pour la grande. Plages provisoires, à confirmer par le métier.
- **Précision** : la courbe de l'outil s'écarte de la coupe réelle de moins de 0,5 mm entre deux points, d'après le calcul sur 200 viroles.
