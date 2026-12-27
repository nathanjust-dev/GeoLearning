import { arc, distance, segment, type Point } from '../geometrie/traits'
import { cap, cc, dd, entre, pol, type Plan } from './plan'
import type { Trace } from './registre'

/** Demi-droite de départ, d'origine O. */
function depart(p: Plan, x = 190): [Point, Point] {
  const O = p.point('O', { x, y: 225 })
  const X = p.point('X', { x: 395, y: 225 })
  p.donner(segment(O, X))
  return [O, X]
}
/** Angle modèle de sommet s, d'ouverture a degrés. */
function modele(p: Plan, nom: string, s: Point, a: number): [Point, Point, Point] {
  const [u, v] = [pol(s, 78, 0), pol(s, 78, a)]
  p.point(nom, s)
  p.donner(segment(s, u))
  p.donner(segment(s, v))
  return [s, u, v]
}
const cote = (p: Plan, O: Point, q: Point, l = 150, tolerance?: number) =>
  p.tracerDroite(O, pol(O, l, cap(O, q)), [O, q], [O, q], tolerance)
const soixante = (p: Plan, O: Point, r = 90) => {
  const [M, Q] = [pol(O, r, 0), pol(O, r, 60)]
  p.coup(O, r, [M, Q], true)
  p.coup(M, r, [Q], true)
  return Q
}

export const ANGLES: Trace[] = [
  {
    id: 'angle-quelconque',
    nom: 'Angle quelconque',
    description: 'Construire n’importe quel angle par sa corde.',
    enonce:
      'Construisez au-dessus de OX l’angle demandé, sans rapporteur, à l’aide de sa corde sur un arc de rayon 100 mm.',
    retenir:
      'Corde = 2 × rayon × sin(angle ÷ 2). Plus le rayon est grand, plus l’angle est précis : une même erreur au compas compte alors moins.',
    source: 'Formule de la corde, contrôlée par le calcul ; Euclide, I.23 pour le report',
    deduite: true,
    construire(h, p) {
      const a = h(38, 20, 120)
      const c = Math.round(2000 * Math.sin((a * Math.PI) / 360)) / 10
      p.precision = `Angle demandé : ${a}°. Corde pour un rayon de 100 mm : 2 × 100 × sin(${(a / 2).toLocaleString('fr-FR')}°) = ${c.toLocaleString('fr-FR')} mm.`
      const [O] = depart(p)
      const M = pol(O, 100, 0)
      const N = cc(O, 100, M, c, pol(O, 100, a))
      p.etape(
        'L’arc de 100 mm',
        'Tracez un arc de centre O et de rayon 100 mm. Il part de OX et monte assez haut.',
        'Pourquoi faut-il un rayon connu ?',
        'Écrivez 100 dans la case de longueur, imposez-la, puis tracez un cercle ou un arc de centre O.',
      )
      p.coup(O, 100, [M, N])
      p.construire(M)
      p.etape(
        'La corde',
        'Reportez la corde sur l’arc, à partir de son croisement avec OX.',
        'Entre quels points de l’arc mesure-t-on la corde ?',
        'Écrivez la corde dans la case et imposez-la. Tracez un arc depuis le croisement avec OX : il coupe le grand arc.',
      )
      p.coup(M, c, [N])
      p.construireA(0.15, N)
      p.etape(
        'Le second côté',
        'Tracez en trait fort le second côté de l’angle, à partir de O.',
        'Par quel point passe-t-il ?',
        'Trait fort : cliquez O, puis le croisement des deux arcs, et prolongez.',
      )
      cote(p, O, N, 150, 0.3)
    },
  },
  {
    id: 'angle-45',
    nom: 'Angle de 45°',
    description: 'Partager un angle droit.',
    enonce: 'Construisez au-dessus de OX un angle de 45° de sommet O.',
    retenir: '45° est la moitié d’un angle droit. En partageant encore, on obtient 22,5°.',
    source: 'Euclide, I.11 et I.9 ; Coey, « Bisect an Angle »',
    construire(h, p) {
      const [O, X] = depart(p, h(150, 120, 190))
      const Y = pol(O, 150, 90)
      p.etape(
        'L’angle droit',
        'Élevez la perpendiculaire à OX au point O.',
        'De quel angle 45° est-il la moitié ?',
        'Outil Trait d’équerre : cliquez OX, puis O, puis montez. Au compas, la construction vue en géométrie de base convient aussi.',
      )
      p.perpendiculaire(O, O, X, 150)
      p.construireSur(O, Y)
      p.etape(
        'La bissectrice',
        'Partagez cet angle droit en deux, puis tracez le côté à 45° en trait fort.',
        'Quelle construction partage un angle en deux ?',
        'Un arc de centre O coupe les deux côtés. Deux arcs égaux depuis ces croisements se coupent sur la bissectrice.',
      )
      cote(p, O, p.bissectrice(O, X, Y, 0, 70))
    },
  },
  {
    id: 'angle-30',
    nom: 'Angle de 30°',
    description: 'Partager un angle de 60°.',
    enonce: 'Construisez au-dessus de OX un angle de 30° de sommet O.',
    retenir: '30° est la moitié de 60°. En partageant encore, on obtient 15°.',
    source: 'Euclide, I.1 et I.9',
    construire(h, p) {
      const [O, X] = depart(p, h(150, 120, 190))
      p.etape(
        'L’angle de 60°',
        'Construisez d’abord un point de la direction à 60°.',
        'Quelle figure a trois angles de 60° ?',
        'Tracez un arc de centre O, puis un arc de même rayon depuis son croisement avec OX.',
      )
      const Q = soixante(p, O)
      p.construireSur(O, Q)
      p.etape(
        'La bissectrice',
        'Partagez cet angle en deux, puis tracez le côté à 30° en trait fort.',
        'De quels deux points faut-il être à égale distance ?',
        'Tracez deux arcs égaux depuis les deux croisements de votre premier arc, puis joignez O à leur croisement.',
      )
      p.ligne(O, Q, 0, 40)
      cote(p, O, p.bissectrice(O, X, Q, 0, 90))
    },
  },
  {
    id: 'angle-75',
    nom: 'Angle de 75°',
    description: 'Combiner 60° et 90°.',
    enonce: 'Construisez au-dessus de OX un angle de 75° de sommet O.',
    retenir: '75° est au milieu de 60° et 90°. Avec 60°, 90° et la bissectrice, on obtient tous les multiples de 15°.',
    source: 'Euclide, I.1, I.9 et I.11',
    construire(h, p) {
      const [O, X] = depart(p, h(170, 130, 200))
      const Y = pol(O, 150, 90)
      p.etape(
        'Les 90°',
        'Élevez la perpendiculaire à OX au point O.',
        'Entre quels angles connus se trouve 75° ?',
        'Outil Trait d’équerre, ou la construction au compas.',
      )
      p.perpendiculaire(O, O, X, 150)
      p.construireSur(O, Y)
      p.etape(
        'Les 60°',
        'Construisez un point de la direction à 60°.',
        'Quel triangle donne 60° ?',
        'Un arc de centre O, puis un arc de même rayon depuis son croisement avec OX. Joignez O à ce point.',
      )
      const Q = soixante(p, O)
      p.ligne(O, Q, 0, 40)
      p.construireSur(O, Q)
      p.etape(
        'La bissectrice',
        'Partagez en deux l’angle compris entre 60° et 90°, puis tracez le côté à 75° en trait fort.',
        'Quel est le milieu de 60 et de 90 ?',
        'Un arc de centre O coupe les deux directions. Deux arcs égaux depuis ces croisements se coupent sur le côté cherché.',
      )
      cote(p, O, p.bissectrice(O, Q, Y, 0, 110))
    },
  },
  {
    id: 'angle-135',
    nom: 'Angle de 135°',
    description: 'Dépasser l’angle droit.',
    enonce: 'O est sur la droite XY. Construisez au-dessus de cette droite un angle XOZ de 135°.',
    retenir: '135° = 90° + 45°. Au-delà de 90°, on complète un angle droit par une bissectrice du côté opposé.',
    source: 'Euclide, I.11 et I.9',
    construire(h, p) {
      const O = p.point('O', { x: h(220, 190, 240), y: 225 })
      const [Y, X] = [p.point('Y', { x: 35, y: 225 }), p.point('X', { x: 390, y: 225 })]
      p.donner(segment(Y, X))
      const Z = pol(O, 150, 90)
      p.etape(
        'L’angle droit',
        'Élevez la perpendiculaire en O.',
        'Comment décomposer 135° en angles connus ?',
        'Outil Trait d’équerre : cliquez la droite, puis O, puis montez.',
      )
      p.perpendiculaire(O, O, X, 150)
      p.construireSur(O, Z)
      p.etape(
        'Les 45° de plus',
        'Partagez en deux l’angle droit situé du côté de Y, puis tracez OZ en trait fort.',
        'De quel côté faut-il ajouter 45° ?',
        'Un arc de centre O coupe OY et la perpendiculaire. Deux arcs égaux depuis ces croisements donnent la direction.',
      )
      cote(p, O, p.bissectrice(O, Z, Y, 0, 70))
    },
  },
  {
    id: 'trisection-droit',
    nom: 'Angle droit en trois',
    description: 'Partager 90° en trois fois 30°.',
    enonce: 'Partagez l’angle droit de sommet S en trois angles égaux.',
    retenir:
      'Le partage en trois marche ici parce que 60° se construit exactement. Pour un angle quelconque, il n’existe pas de méthode exacte à la règle et au compas.',
    source: 'Euclide, I.1 ; Coey, « Divide a Circle Into 12 Equal Parts »',
    construire(h, p) {
      const S = p.point('S', { x: 120, y: 240 })
      const r = h(110, 80, 130)
      p.donner(segment(S, pol(S, 200, 0)))
      p.donner(segment(S, pol(S, 200, 90)))
      const [M, N, Q, T] = [0, 90, 60, 30].map((a) => pol(S, r, a)) as [Point, Point, Point, Point]
      p.etape(
        'Les deux points de partage',
        'Construisez un point à 60° de chaque côté de l’angle droit.',
        'Que reste-t-il de 90° quand on enlève 60° ?',
        'Tracez un arc de centre S qui coupe les deux côtés. Avec la même ouverture, tracez un arc depuis chacun de ces croisements.',
      )
      p.geste(arc(S, r, -Math.PI / 2 - 0.05, Math.PI / 2 + 0.1), [S], true)
      p.coup(M, r, [Q], true)
      p.coup(N, r, [T], true)
      p.construireSur(S, Q)
      p.construireSur(S, T)
      p.etape(
        'Les deux droites',
        'Tracez en trait fort les deux droites de partage, à partir de S.',
        'Par quels points passent-elles ?',
        'Trait fort : joignez S à chacun des deux croisements.',
      )
      cote(p, S, T, 180)
      cote(p, S, Q, 180)
    },
  },
  {
    id: 'somme-angles',
    nom: 'Somme de deux angles',
    description: 'Ajouter deux angles au compas.',
    enonce: 'Construisez au-dessus de OX un angle égal à la somme des angles de sommets S et T.',
    retenir:
      'Le second angle se reporte à partir du côté que vous venez de construire. En le reportant vers l’intérieur, on obtiendrait la différence.',
    source: 'Euclide, I.23 ; Coey, « Copy an Angle »',
    construire(h, p) {
      const [a, b] = [h(35, 25, 50), h(25, 20, 40)]
      const m1 = modele(p, 'S', { x: 40, y: 110 }, a)
      const m2 = modele(p, 'T', { x: 40, y: 225 }, b)
      const [O, X] = depart(p)
      p.etape(
        'Le premier angle',
        'Reportez l’angle de sommet S sur OX.',
        'Que faut-il reporter : la longueur des côtés ou leur écartement ?',
        'Tracez le même arc depuis S et depuis O. Prenez l’écartement des deux côtés sur le modèle, puis reportez-le sur l’arc de O.',
      )
      const Q = p.report(...m1, O, X, 1, 130, 60)
      p.construireSur(O, Q)
      p.etape(
        'Le second angle',
        'Reportez l’angle de sommet T à partir du côté obtenu, puis tracez le dernier côté en trait fort.',
        'De quel côté faut-il repartir pour ajouter ?',
        'Même méthode, mais en partant du côté que vous venez de construire, et en tournant dans le même sens.',
      )
      cote(p, O, p.report(...m2, O, Q, 1, 0, 45), 160)
    },
  },
]

/** Demi-cercle au-dessus de son diamètre. */
const demiCercle = (c: Point, r: number) => arc(c, r, -Math.PI - 0.03, Math.PI + 0.06)

export const TRIANGLES: Trace[] = [
  {
    id: 'triangle-3cotes',
    nom: 'Triangle par trois côtés',
    description: 'La base de la triangulation.',
    enonce:
      'Construisez au-dessus de la droite le triangle ABC : AB = a, AC = b, BC = c. Les longueurs sont données par les trois segments.',
    retenir:
      'Trois longueurs suffisent à fixer un triangle. C’est ainsi que l’on développe un carré-rond, triangle après triangle.',
    source: 'Euclide, I.22 ; Coey, « Construct Triangles (Triangulation) »',
    construire(h, p) {
      const [a, b, c] = [
        p.longueur('a', 40, 25, h(160, 145, 175)),
        p.longueur('b', 40, 48, h(125, 110, 135)),
        p.longueur('c', 40, 71, h(100, 90, 115)),
      ]
      const A = p.point('A', { x: 110, y: 260 })
      p.donner(segment(A, { x: 380, y: 260 }))
      const B = pol(A, a, 0)
      const C = cc(A, b, B, c, pol(A, b, 60))
      p.etape(
        'Le premier côté',
        'Reportez la longueur a sur la droite, à partir de A, pour obtenir B.',
        'Quel côté est posé sur la droite ?',
        'Prenez l’écartement aa′, puis tracez un arc de centre A qui coupe la droite.',
      )
      p.coup(A, a, [B])
      p.construire(B)
      p.etape(
        'Le troisième sommet',
        'Construisez C, à la distance b de A et à la distance c de B.',
        'Où sont tous les points situés à la distance b de A ?',
        'Tracez un arc de centre A et de rayon b, puis un arc de centre B et de rayon c. C est leur croisement.',
      )
      p.coup(A, b, [C])
      p.coup(B, c, [C])
      p.construire(C)
      p.etape(
        'Le triangle',
        'Tracez le triangle ABC en trait fort.',
        'Combien de côtés faut-il repasser ?',
        'Trait fort, outil Segment : A, B, C, puis retour en A.',
      )
      p.polygone(A, B, C)
    },
  },
  {
    id: 'triangle-equilateral',
    nom: 'Triangle équilatéral',
    description: 'Trois côtés égaux à partir d’un seul.',
    enonce: 'Construisez au-dessus de AB le triangle équilatéral de côté AB.',
    retenir: 'C’est la toute première construction d’Euclide. Elle donne aussi l’angle de 60°.',
    source: 'Euclide, I.1',
    construire(h, p) {
      const A = p.point('A', { x: 110, y: 245 })
      const B = p.point('B', pol(A, h(190, 150, 210), h(0, 0, 8)))
      p.donner(segment(A, B))
      const C = pol(A, distance(A, B), cap(A, B) + 60)
      p.etape(
        'Le troisième sommet',
        'Construisez le point C, à la distance AB de A et de B.',
        'Quelle ouverture de compas faut-il garder ?',
        'Tracez un arc de centre A passant par B, puis un arc de centre B passant par A.',
      )
      p.coup(A, B, [C])
      p.coup(B, A, [C])
      p.construire(C)
      p.etape(
        'Le triangle',
        'Tracez le triangle ABC en trait fort.',
        'AB fait-il partie du résultat ?',
        'Trait fort, outil Segment : repassez aussi AB.',
      )
      p.polygone(A, B, C)
    },
  },
  {
    id: 'triangle-2cotes-angle',
    nom: 'Triangle, deux côtés et l’angle',
    description: 'Reporter un angle, puis deux longueurs.',
    enonce:
      'Construisez au-dessus de la droite le triangle ABC : l’angle en A est celui de sommet S, AB = c et AC = b.',
    retenir:
      'Deux côtés et l’angle qu’ils forment fixent un seul triangle. L’angle doit être celui compris entre les deux côtés.',
    source: 'Euclide, I.23 et I.3',
    construire(h, p) {
      const m = modele(p, 'S', { x: 40, y: 150 }, h(50, 35, 65))
      const c = p.longueur('c', 40, 25, h(150, 130, 165))
      const b = p.longueur('b', 40, 48, h(120, 100, 135))
      const A = p.point('A', { x: 175, y: 255 })
      const X = { x: 390, y: 255 }
      p.donner(segment(A, X))
      const B = pol(A, c, 0)
      p.etape(
        'L’angle en A',
        'Reportez l’angle de sommet S sur la droite, au point A.',
        'Quelle construction recopie un angle ?',
        'Le même arc depuis S et depuis A, puis l’écartement des côtés reporté sur l’arc de A.',
      )
      const Q = p.report(...m, A, X, 1, 150, 60)
      p.construireSur(A, Q)
      p.etape(
        'Les sommets B et C',
        'Reportez c sur la droite et b sur le nouveau côté, à partir de A.',
        'Sur quel côté va chaque longueur ?',
        'Prenez l’écartement cc′ et reportez-le depuis A sur la droite. Faites de même avec bb′ sur l’autre côté.',
      )
      const C = pol(A, b, cap(A, Q))
      p.coup(A, c, [B])
      p.coup(A, b, [C])
      p.construire(B, C)
      p.etape(
        'Le triangle',
        'Tracez le triangle ABC en trait fort.',
        'Quel côté n’est pas encore tracé ?',
        'Trait fort, outil Segment : A, B, C, puis retour en A.',
      )
      p.polygone(A, B, C)
    },
  },
  {
    id: 'triangle-cote-2angles',
    nom: 'Triangle, un côté et deux angles',
    description: 'Le troisième sommet par deux directions.',
    enonce:
      'Construisez au-dessus de AB le triangle ABC : l’angle en A est celui de sommet S, l’angle en B celui de sommet T.',
    retenir: 'Deux directions suffisent à placer un point. C’est aussi le principe des relevés par visée.',
    source: 'Euclide, I.23',
    construire(h, p) {
      const m1 = modele(p, 'S', { x: 40, y: 100 }, h(55, 45, 62))
      const m2 = modele(p, 'T', { x: 40, y: 200 }, h(45, 38, 58))
      const A = p.point('A', { x: 180, y: 265 })
      const B = p.point('B', { x: 180 + h(190, 160, 205), y: 265 })
      p.donner(segment(A, B))
      p.etape(
        'L’angle en A',
        'Reportez l’angle de sommet S au point A, au-dessus de AB.',
        'Quel est le premier côté de cet angle ?',
        'Le même arc depuis S et depuis A, puis l’écartement des côtés reporté sur l’arc de A.',
      )
      const Q = p.report(...m1, A, B, 1, 215, 55)
      p.construireSur(A, Q)
      p.etape(
        'L’angle en B',
        'Reportez l’angle de sommet T au point B, vers l’intérieur : les deux côtés se croisent en C.',
        'Dans quel sens faut-il ouvrir l’angle en B ?',
        'Même méthode depuis B, en partant du côté BA. Prolongez jusqu’au croisement.',
      )
      const V = p.report(...m2, B, A, -1, 215, 55)
      const C = dd(A, Q, B, V)
      p.construire(C)
      p.etape(
        'Le triangle',
        'Tracez le triangle ABC en trait fort.',
        'Où s’arrêtent les deux côtés construits ?',
        'Trait fort, outil Segment : A, B, C, puis retour en A.',
      )
      p.polygone(A, B, C)
    },
  },
  {
    id: 'triangle-isocele',
    nom: 'Triangle isocèle',
    description: 'Une base et une hauteur.',
    enonce: 'Construisez au-dessus de AB le triangle isocèle de base AB et de hauteur h.',
    retenir:
      'Dans un triangle isocèle, la hauteur passe par le milieu de la base. La vue de face d’un cône se trace ainsi.',
    source: 'Euclide, I.10 et I.11',
    construire(h, p) {
      const H = p.longueur('h', 40, 30, h(140, 110, 165))
      const A = p.point('A', { x: 110, y: 255 })
      const B = p.point('B', { x: 110 + h(180, 140, 210), y: 255 })
      p.donner(segment(A, B))
      const M = entre(A, B)
      const C = pol(M, H, 90)
      p.etape(
        'L’axe',
        'Construisez la médiatrice de AB et prolongez-la vers le haut.',
        'Où se trouve le sommet, s’il est à égale distance de A et de B ?',
        'Deux arcs de même ouverture depuis A et B, puis la droite par leurs croisements.',
      )
      p.mediatrice(A, B, 4, H + 12 - 0.46 * distance(A, B))
      p.construire(M)
      p.etape(
        'Le sommet',
        'Reportez la hauteur h sur l’axe, à partir du milieu de AB.',
        'D’où part la hauteur ?',
        'Prenez l’écartement hh′, puis tracez un arc depuis le milieu de AB.',
      )
      p.coup(M, H, [C])
      p.construire(C)
      p.etape(
        'Le triangle',
        'Tracez le triangle en trait fort.',
        'La hauteur fait-elle partie du contour ?',
        'Trait fort, outil Segment : A, B, le sommet, puis retour en A.',
      )
      p.polygone(A, B, C)
    },
  },
  {
    id: 'triangle-rectangle',
    nom: 'Triangle rectangle',
    description: 'L’angle droit donné par un demi-cercle.',
    enonce: 'Construisez au-dessus de AB le triangle ABC, rectangle en C, d’hypoténuse AB et de côté AC = b.',
    retenir:
      'Un point du cercle de diamètre AB voit AB sous un angle droit. Cette propriété permet de contrôler une équerre.',
    source: 'Euclide, III.31 et IV.1',
    construire(h, p) {
      const b = p.longueur('b', 40, 30, h(130, 100, 165))
      const A = p.point('A', { x: 100, y: 235 })
      const B = p.point('B', { x: 100 + h(220, 200, 240), y: 235 })
      p.donner(segment(A, B))
      const M = entre(A, B)
      const r = distance(A, M)
      const C = cc(A, b, M, r, pol(M, r, 90))
      p.etape(
        'Le milieu de AB',
        'Construisez le milieu de l’hypoténuse.',
        'Sur quelle courbe se trouvent tous les sommets d’angle droit ?',
        'Construisez la médiatrice de AB : elle coupe AB en son milieu.',
      )
      p.mediatrice(A, B, 4)
      p.construire(M)
      p.etape(
        'Le sommet C',
        'Tracez le demi-cercle de diamètre AB, puis reportez b depuis A.',
        'Quel est le rayon de ce demi-cercle ?',
        'Un arc de centre le milieu, passant par A. Un arc de centre A et de rayon b le coupe en C.',
      )
      p.geste(demiCercle(M, r), [M, A])
      p.coup(A, b, [C])
      p.construire(C)
      p.etape(
        'Le triangle',
        'Tracez le triangle ABC en trait fort.',
        'Quel côté est l’hypoténuse ?',
        'Trait fort, outil Segment : A, B, C, puis retour en A.',
      )
      p.polygone(A, B, C)
    },
  },
]

export const QUADRILATERES: Trace[] = [
  {
    id: 'carre-cote',
    nom: 'Carré de côté donné',
    description: 'Équerre et report de longueur.',
    enonce: 'Construisez au-dessus de AB le carré ABCD.',
    retenir:
      'Deux perpendiculaires et deux reports suffisent. Contrôlez toujours un carré par l’égalité de ses diagonales.',
    source: 'Euclide, I.46',
    construire(h, p) {
      const A = p.point('A', { x: 120, y: 250 })
      const B = p.point('B', pol(A, h(170, 130, 190), h(0, 0, 10)))
      p.donner(segment(A, B))
      const s = distance(A, B)
      const [D, C] = [pol(A, s, cap(A, B) + 90), pol(B, s, cap(A, B) + 90)]
      p.etape(
        'Les deux perpendiculaires',
        'Élevez une perpendiculaire à AB en A et en B.',
        'Quel angle font deux côtés voisins ?',
        'Outil Trait d’équerre : cliquez AB, puis A, puis montez. Recommencez en B.',
      )
      p.perpendiculaire(A, A, B, s + 12)
      p.perpendiculaire(B, A, B, s + 12)
      p.construireSur(A, D)
      p.construireSur(B, C)
      p.etape(
        'Les sommets C et D',
        'Reportez la longueur AB sur chaque perpendiculaire.',
        'Quelle longueur ont les quatre côtés ?',
        'Un arc de centre A passant par B donne D. Un arc de centre B passant par A donne C.',
      )
      p.coup(A, B, [D])
      p.coup(B, A, [C])
      p.construire(C, D)
      p.etape(
        'Le carré',
        'Tracez le carré ABCD en trait fort.',
        'Combien de côtés reste-t-il à repasser ?',
        'Trait fort, outil Segment : A, B, C, D, puis retour en A.',
      )
      p.polygone(A, B, C, D)
    },
  },
  {
    id: 'carre-diagonale',
    nom: 'Carré de diagonale donnée',
    description: 'Partir des diagonales plutôt que du côté.',
    enonce: 'Construisez le carré ABCD dont AC est une diagonale.',
    retenir: 'Les diagonales d’un carré sont égales, perpendiculaires, et se coupent en leur milieu.',
    source: 'Euclide, IV.6',
    construire(h, p) {
      const t = h(20, 0, 40)
      const M = { x: 210, y: 150 }
      const r = h(105, 80, 120)
      const [A, C] = [p.point('A', pol(M, r, t + 180)), p.point('C', pol(M, r, t))]
      p.donner(segment(A, C))
      const [B, D] = [pol(M, r, t - 90), pol(M, r, t + 90)]
      p.etape(
        'L’autre diagonale',
        'Construisez la médiatrice de AC : elle porte l’autre diagonale.',
        'Comment se coupent les diagonales d’un carré ?',
        'Deux arcs de même ouverture depuis A et C, puis la droite par leurs croisements.',
      )
      p.mediatrice(A, C, 0.1 * r + 8)
      p.construire(M)
      p.etape(
        'Les sommets B et D',
        'Reportez la moitié de AC de part et d’autre du centre.',
        'À quelle distance du centre sont les quatre sommets ?',
        'Tracez un cercle de centre le milieu, passant par A.',
      )
      p.cercle(M, A)
      p.construire(B, D)
      p.etape(
        'Le carré',
        'Tracez le carré en trait fort.',
        'Dans quel ordre joindre les sommets ?',
        'Trait fort, outil Segment : A, puis un sommet voisin, puis C, puis le dernier.',
      )
      p.polygone(A, B, C, D)
    },
  },
  {
    id: 'losange',
    nom: 'Losange',
    description: 'Une diagonale et un côté.',
    enonce: 'Construisez le losange ABCD de diagonale AC et de côté c.',
    retenir: 'Un losange est formé de deux triangles isocèles égaux. Quatre arcs de même ouverture suffisent.',
    source: 'Euclide, I.22 (deux fois)',
    deduite: true,
    construire(h, p) {
      const c = p.longueur('c', 40, 30, h(125, 118, 140))
      const A = p.point('A', { x: 100, y: 160 })
      const C = p.point('C', { x: 100 + h(210, 180, 225), y: 160 })
      p.donner(segment(A, C))
      const [D, B] = [90, -90].map((a) => cc(A, c, C, c, pol(entre(A, C), 100, a))) as [Point, Point]
      p.etape(
        'Les sommets B et D',
        'Construisez les deux points situés à la distance c de A et de C.',
        'Que peut-on dire des quatre côtés d’un losange ?',
        'Prenez l’écartement cc′ et gardez-le. Tracez un arc de chaque côté de AC, depuis A puis depuis C.',
      )
      p.coup(A, c, [B, D])
      p.coup(C, c, [B, D])
      p.construire(B, D)
      p.etape(
        'Le losange',
        'Tracez le losange en trait fort.',
        'La diagonale fait-elle partie du contour ?',
        'Trait fort, outil Segment : A, B, C, D, puis retour en A.',
      )
      p.polygone(A, B, C, D)
    },
  },
  {
    id: 'parallelogramme',
    nom: 'Parallélogramme',
    description: 'Fermer une figure par deux arcs.',
    enonce: 'AB et AD sont deux côtés d’un parallélogramme. Construisez le quatrième sommet, puis le contour.',
    retenir: 'Les côtés opposés sont égaux : deux reports suffisent, sans tracer de parallèle.',
    source: 'Euclide, I.33 et I.34 (côtés opposés égaux et parallèles), avec I.22',
    deduite: true,
    construire(h, p) {
      const A = p.point('A', { x: 90, y: 235 })
      const B = p.point('B', { x: 90 + h(180, 150, 200), y: 235 })
      const D = p.point('D', pol(A, h(130, 110, 150), h(65, 50, 80)))
      p.donner(segment(A, B))
      p.donner(segment(A, D))
      const C = { x: D.x + B.x - A.x, y: D.y }
      p.etape(
        'Le sommet C',
        'Construisez C, à la distance AB de D et à la distance AD de B.',
        'Que peut-on dire des côtés opposés ?',
        'Prenez l’écartement AB et tracez un arc depuis D. Prenez l’écartement AD et tracez un arc depuis B.',
      )
      p.coup(D, p.prendre(A, B), [C])
      p.coup(B, p.prendre(A, D), [C])
      p.construire(C)
      p.etape(
        'Le parallélogramme',
        'Tracez le contour ABCD en trait fort.',
        'Quels côtés étaient déjà donnés ?',
        'Trait fort, outil Segment : repassez aussi AB et AD.',
      )
      p.polygone(A, B, C, D)
    },
  },
  {
    id: 'carre-aire',
    nom: 'Carré de même aire',
    description: 'Transformer un rectangle en carré.',
    enonce:
      'Construisez, à droite de BC, un carré de même aire que le rectangle ABCD. Un de ses côtés part de B, sur la droite BC.',
    retenir:
      'Le côté du carré multiplié par lui-même égale longueur × largeur. La construction donne cette racine carrée sans calcul.',
    source: 'Euclide, II.14',
    construire(h, p) {
      const [a, b] = [h(130, 115, 145), h(60, 45, 75)]
      const A = p.point('A', { x: 60, y: 235 })
      const B = p.point('B', { x: 60 + a, y: 235 })
      const C = p.point('C', { x: 60 + a, y: 235 - b })
      const D = p.point('D', { x: 60, y: 235 - b })
      for (const [u, v] of [
        [A, B],
        [B, C],
        [C, D],
        [D, A],
      ] as const)
        p.donner(segment(u, v))
      const E = { x: B.x + b, y: 235 }
      const M = entre(A, E)
      const s = Math.sqrt(a * b)
      const [H, L, K] = [pol(B, s, 90), pol(B, s, 0), { x: B.x + s, y: B.y - s }]
      p.etape(
        'Longueur et largeur bout à bout',
        'Prolongez AB et reportez-y la largeur BC, à partir de B.',
        'Quelles longueurs faut-il multiplier ?',
        'Tracez la droite AB, puis un arc de centre B passant par C.',
      )
      p.ligne(A, B, 0, s + 12)
      p.coup(B, C, [E])
      p.construire(E)
      p.etape(
        'Le côté du carré',
        'Tracez le demi-cercle qui a pour diamètre cette longueur totale. La droite BC le coupe à la bonne hauteur.',
        'Où est le centre de ce demi-cercle ?',
        'Construisez le milieu de la longueur totale par une médiatrice, puis le demi-cercle. Prolongez BC jusqu’à lui.',
      )
      p.mediatrice(A, E, 4, 4)
      p.geste(demiCercle(M, distance(A, M)), [M, A])
      p.ligne(B, C, 0, s - b + 10)
      p.construire(H)
      p.etape(
        'Le carré',
        'Construisez le carré à droite de cette hauteur et tracez-le en trait fort.',
        'Quel côté du carré connaissez-vous maintenant ?',
        'Reportez la hauteur trouvée sur la droite AB, à partir de B. Deux arcs de même ouverture donnent le quatrième sommet.',
      )
      p.coup(B, H, [L])
      p.coup(H, B, [K])
      p.coup(L, B, [K])
      p.polygone(B, L, K, H)
    },
  },
]
