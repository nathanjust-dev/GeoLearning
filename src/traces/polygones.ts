import { cercle, distance, segment, type Point } from '../geometrie/traits'
import { cap, cc, dd, entre, pol, reguliers, type Plan } from './plan'
import type { Hasard, Trace } from './registre'

const CONTOUR =
  'Trait fort, outil Segment : cliquez les sommets dans l’ordre, en attendant à chaque fois le carré vert.'

/** Cercle donné, de centre O, avec un premier sommet A. */
function cercleDonne(h: Hasard, p: Plan, r = h(110, 85, 120)) {
  const O = p.point('O', { x: 210, y: 148 })
  const t = h(90, 70, 110)
  const A = p.point('A', pol(O, r, t))
  p.donner(cercle(O, r))
  return { O, A, r, t }
}

function diametre(p: Plan, O: Point, A: Point) {
  const r = distance(O, A)
  p.ligne(A, O, 0, r + 8)
  return entre(A, O, 2)
}

/** Côté du décagone, en prolongeant un rayon perpendiculaire à OA (Euclide, II.11 et IV.10). */
function sectionDuRayon(p: Plan, O: Point, A: Point, r: number, t: number): Point {
  const K = pol(O, r, t + 90)
  const M = entre(O, K)
  const F = pol(O, (r * (Math.sqrt(5) - 1)) / 2, t - 90)
  p.etape(
    'Le milieu d’un rayon perpendiculaire',
    'Tracez le rayon OA et le diamètre perpendiculaire, puis construisez le milieu M d’un des deux rayons de ce diamètre.',
    'De quelles longueurs part la section d’or : un côté et sa moitié, à angle droit ?',
    'Tracez OA, puis la perpendiculaire en O, des deux côtés, jusqu’au cercle. La médiatrice d’un de ces deux rayons donne M. Pour suivre la correction, prenez celui de gauche quand A est en haut.',
  )
  p.ligne(O, A)
  p.perpendiculaire(O, O, A, r + 6, r + 6)
  p.mediatrice(O, K, 4)
  p.construire(M)
  p.etape(
    'La section du rayon',
    'Reportez la distance MA sur le diamètre perpendiculaire, à partir de M, du côté de O. Vous obtenez F.',
    'Quelle longueur, ajoutée à la moitié du rayon, donne MA ?',
    'Un arc de centre M passant par A coupe le diamètre en F. La longueur OF est le côté du décagone.',
  )
  p.coup(M, A, [F])
  p.construire(F)
  return F
}

export const POLYGONES: Trace[] = [
  {
    id: 'triangle-inscrit',
    nom: 'Triangle équilatéral inscrit',
    description: 'Un cercle partagé en trois.',
    enonce: 'Inscrivez dans le cercle un triangle équilatéral de sommet A.',
    retenir: 'Un sommet sur deux de l’hexagone donne le triangle équilatéral : c’est la division en 3.',
    source: 'Euclide, IV.15 et IV.2',
    construire(h, p) {
      const { O, A } = cercleDonne(h, p)
      const s = reguliers(O, A, 3)
      p.etape(
        'Les deux autres sommets',
        'Tracez le diamètre qui part de A, puis reportez le rayon de part et d’autre du point opposé.',
        'Combien de rayons séparent deux sommets, le long du cercle ?',
        'Depuis le point opposé à A, un arc passant par O coupe le cercle aux deux sommets.',
      )
      const G = diametre(p, O, A)
      p.coup(G, O, [s[1]!, s[2]!])
      p.construire(s[1]!, s[2]!)
      p.etape('Le triangle', 'Tracez le triangle en trait fort.', 'Le point opposé à A est-il un sommet ?', CONTOUR)
      p.polygone(...s)
    },
  },
  {
    id: 'carre-inscrit',
    nom: 'Carré inscrit',
    description: 'Deux diamètres perpendiculaires.',
    enonce: 'Inscrivez dans le cercle un carré de sommet A.',
    retenir: 'C’est le plus grand carré que l’on puisse tirer d’un disque : utile pour choisir un rond à usiner.',
    source: 'Euclide, IV.6',
    construire(h, p) {
      const { O, A, r } = cercleDonne(h, p)
      const s = reguliers(O, A, 4)
      p.etape(
        'Les deux diamètres',
        'Tracez le diamètre qui part de A, puis le diamètre perpendiculaire.',
        'Quel angle font les diagonales d’un carré ?',
        'Droite AO, puis trait d’équerre ou médiatrice en O, jusqu’au cercle des deux côtés.',
      )
      diametre(p, O, A)
      p.perpendiculaire(O, O, A, r + 8, r + 8)
      p.construire(s[1]!, s[2]!, s[3]!)
      p.etape('Le carré', 'Tracez le carré en trait fort.', 'Dans quel ordre joindre les quatre points ?', CONTOUR)
      p.polygone(...s)
    },
  },
  {
    id: 'carre-circonscrit',
    nom: 'Carré autour d’un cercle',
    description: 'Quatre tangentes d’équerre.',
    enonce: 'Construisez le carré dont les quatre côtés touchent le cercle, l’un d’eux au point A.',
    retenir: 'Chaque côté est perpendiculaire au rayon du point de contact. Le côté du carré est égal au diamètre.',
    source: 'Euclide, IV.7',
    construire(h, p) {
      const { O, A, r, t } = cercleDonne(h, p, h(95, 75, 100))
      const contacts = reguliers(O, A, 4)
      const sommets = [0, 1, 2, 3].map((k) => pol(O, r * Math.SQRT2, t + 45 + 90 * k))
      p.etape(
        'Les points de contact',
        'Tracez le diamètre qui part de A et le diamètre perpendiculaire.',
        'Où chaque côté touche-t-il le cercle ?',
        'Droite AO, puis trait d’équerre en O, jusqu’au cercle des deux côtés.',
      )
      diametre(p, O, A)
      p.perpendiculaire(O, O, A, r + 8, r + 8)
      p.construire(...contacts.slice(1))
      p.etape(
        'Les tangentes',
        'Menez la tangente à chacun des quatre points de contact, jusqu’aux croisements.',
        'Quel angle fait une tangente avec le rayon ?',
        'Outil Trait d’équerre : cliquez un diamètre, puis son extrémité, puis tracez assez loin des deux côtés.',
      )
      for (const c of contacts) p.perpendiculaire(c, O, c, r + 8, r + 8)
      p.construire(...sommets)
      p.etape('Le carré', 'Tracez le carré en trait fort, de coin en coin.', 'Où s’arrêtent les côtés ?', CONTOUR)
      p.polygone(...sommets)
    },
  },
  {
    id: 'pentagone-inscrit',
    nom: 'Pentagone inscrit',
    description: 'Un cercle partagé en cinq.',
    enonce: 'Inscrivez dans le cercle un pentagone régulier de sommet A.',
    retenir:
      'Le rayon coupé selon la section d’or donne le côté du décagone. Deux pas de décagone font un pas de pentagone.',
    source: 'Euclide, II.11, IV.10 et IV.11',
    deduite: true,
    construire(h, p) {
      const { O, A, r, t } = cercleDonne(h, p)
      const s = reguliers(O, A, 5)
      const F = sectionDuRayon(p, O, A, r, t)
      const [u, v] = [pol(O, r, t + 36), pol(O, r, t - 36)]
      p.etape(
        'Les cinq sommets',
        'Reportez OF deux fois de chaque côté de A : vous obtenez deux sommets voisins de A. Reportez ensuite le côté du pentagone.',
        'Combien de côtés de décagone tiennent dans un côté de pentagone ?',
        'Gardez l’ouverture OF : depuis A, puis depuis chaque nouveau point. Prenez ensuite l’écartement entre A et un sommet voisin, et reportez-le depuis ces sommets.',
      )
      p.coup(A, p.prendre(O, F), [u, v])
      p.coup(u, distance(O, F), [s[1]!])
      p.coup(v, distance(O, F), [s[4]!])
      p.coup(s[1]!, A, [s[2]!])
      p.coup(s[4]!, A, [s[3]!])
      p.construire(...s.slice(1))
      p.etape('Le pentagone', 'Tracez le pentagone en trait fort.', 'Les cinq côtés sont-ils égaux ?', CONTOUR)
      p.polygone(...s)
    },
  },
  {
    id: 'pentagone-cote',
    nom: 'Pentagone de côté donné',
    description: 'Passer du côté à la diagonale.',
    enonce: 'Construisez au-dessus de AB le pentagone régulier de côté AB.',
    retenir:
      'Dans un pentagone régulier, la diagonale et le côté sont dans le rapport de la section d’or, environ 1,618.',
    source: 'Euclide, II.11, IV.10 et IV.11',
    deduite: true,
    construire(h, p) {
      const s = h(105, 90, 115)
      const A = p.point('A', { x: 150, y: 250 })
      const B = p.point('B', { x: 150 + s, y: 250 })
      p.donner(segment(A, B))
      const M = entre(A, B)
      const K = pol(B, s, 90)
      const F = pol(M, distance(M, K), 0)
      const d = distance(A, F)
      const D = cc(A, d, B, d, pol(M, 200, 90))
      const [C, E] = [cc(B, s, A, d, pol(B, 200, 60)), cc(A, s, B, d, pol(A, 200, 120))]
      p.etape(
        'Une perpendiculaire égale au côté',
        'Construisez le milieu M de AB. Élevez en B une perpendiculaire et reportez-y la longueur AB : vous obtenez K.',
        'De quel triangle rectangle part la section d’or ?',
        'Médiatrice de AB pour le milieu, trait d’équerre en B, puis arc de centre B passant par A.',
      )
      p.mediatrice(A, B, 4)
      p.perpendiculaire(B, A, B, s + 12)
      p.coup(B, A, [K])
      p.construire(M, K)
      p.etape(
        'La diagonale',
        'Prolongez AB au-delà de B et reportez-y MK, à partir de M. Vous obtenez F : AF est la diagonale.',
        'Quelle longueur faut-il ajouter à la moitié du côté ?',
        'Droite AB, puis arc de centre M passant par K.',
      )
      p.ligne(A, B, 0, s)
      p.coup(M, K, [F])
      p.construire(F)
      p.etape(
        'Les trois autres sommets',
        'Construisez les trois sommets à l’aide du côté et de la diagonale.',
        'À quelles distances de A et de B se trouve chaque sommet ?',
        'Le sommet du haut est à la distance AF de A et de B. Les deux autres sont à la distance AB de l’un et AF de l’autre.',
      )
      p.prendre(A, F)
      p.coup(A, d, [D, C])
      p.coup(B, d, [D, E])
      p.coup(B, A, [C])
      p.coup(A, B, [E])
      p.construire(C, D, E)
      p.etape('Le pentagone', 'Tracez le pentagone en trait fort.', 'AB fait-il partie du contour ?', CONTOUR)
      p.polygone(A, B, C, D, E)
    },
  },
  {
    id: 'hexagone-cote',
    nom: 'Hexagone de côté donné',
    description: 'Un écrou à partir d’un côté.',
    enonce: 'Construisez au-dessus de AB l’hexagone régulier de côté AB.',
    retenir: 'Le côté de l’hexagone est égal au rayon de son cercle. Il suffit donc de trouver le centre.',
    source: 'Euclide, I.1 et IV.15 ; Coey, « Create a Hexagon »',
    construire(h, p) {
      const s = h(110, 85, 120)
      const A = p.point('A', { x: 155, y: 258 })
      const B = p.point('B', { x: 155 + s, y: 258 })
      p.donner(segment(A, B))
      const O = pol(A, s, 60)
      const v = reguliers(O, A, 6)
      p.etape(
        'Le centre',
        'Construisez le centre O, à la distance AB de A et de B.',
        'Quel triangle forment deux sommets voisins et le centre ?',
        'Un arc de centre A passant par B, un arc de centre B passant par A.',
      )
      p.coup(A, B, [O])
      p.coup(B, A, [O])
      p.construire(O)
      p.etape(
        'Les sommets',
        'Tracez le cercle, puis reportez le côté à partir de A et de B.',
        'Combien de fois le rayon tient-il sur le cercle ?',
        'Cercle de centre O passant par A. Gardez le même rayon et reportez-le de proche en proche.',
      )
      p.cercle(O, A)
      p.coup(A, O, [v[5]!])
      p.coup(B, O, [v[2]!])
      p.coup(v[2]!, O, [v[3]!])
      p.coup(v[5]!, O, [v[4]!])
      p.construire(...v.slice(2))
      p.etape('L’hexagone', 'Tracez l’hexagone en trait fort.', 'Combien de côtés faut-il repasser ?', CONTOUR)
      p.polygone(...v)
    },
  },
  {
    id: 'hexagone-circonscrit',
    nom: 'Hexagone autour d’un cercle',
    description: 'La forme d’un écrou, par sa cote sur plats.',
    enonce: 'Construisez l’hexagone régulier dont les six côtés touchent le cercle, l’un d’eux au point A.',
    retenir: 'La cote « sur plats » d’un écrou est le diamètre du cercle intérieur. On part donc de lui.',
    source: 'Euclide, IV.12 (même principe) et IV.15',
    deduite: true,
    construire(h, p) {
      const { O, A, r, t } = cercleDonne(h, p, h(100, 80, 110))
      const contacts = reguliers(O, A, 6)
      const sommets = contacts.map((_, k) => pol(O, r / Math.cos(Math.PI / 6), t + 30 + 60 * k))
      p.etape(
        'Les six points de contact',
        'Partagez le cercle en 6 à partir de A.',
        'Combien de côtés, donc combien de contacts ?',
        'Diamètre AO, puis reportez le rayon de part et d’autre de A et du point opposé.',
      )
      const G = diametre(p, O, A)
      p.coup(A, O, [contacts[1]!, contacts[5]!])
      p.coup(G, O, [contacts[2]!, contacts[4]!])
      p.construire(...contacts.slice(1))
      p.etape(
        'Les tangentes',
        'Tracez les trois diamètres, puis la tangente à chaque point de contact.',
        'Quel angle fait une tangente avec le rayon ?',
        'Joignez les points opposés. Trait d’équerre : cliquez un diamètre, puis son extrémité, et tracez des deux côtés.',
      )
      p.ligne(contacts[1]!, contacts[4]!)
      p.ligne(contacts[2]!, contacts[5]!)
      for (const c of contacts) p.perpendiculaire(c, O, c, 0.58 * r + 8, 0.58 * r + 8)
      p.construire(...sommets)
      p.etape(
        'L’hexagone',
        'Tracez l’hexagone en trait fort, de coin en coin.',
        'Où se croisent deux tangentes voisines ?',
        CONTOUR,
      )
      p.polygone(...sommets)
    },
  },
  {
    id: 'octogone-inscrit',
    nom: 'Octogone inscrit',
    description: 'Un cercle partagé en huit.',
    enonce: 'Inscrivez dans le cercle un octogone régulier de sommet A.',
    retenir: 'On double le nombre de côtés en partageant chaque angle en deux : 4, 8, 16…',
    source: 'Euclide, IV.6, I.9 et III.30',
    deduite: true,
    construire(h, p) {
      const { O, A, r } = cercleDonne(h, p)
      const s = reguliers(O, A, 8)
      p.etape(
        'La division en 4',
        'Tracez le diamètre qui part de A et le diamètre perpendiculaire.',
        'Quelle division précède la division en 8 ?',
        'Droite AO, puis trait d’équerre en O, jusqu’au cercle des deux côtés.',
      )
      diametre(p, O, A)
      p.perpendiculaire(O, O, A, r + 8, r + 8)
      p.construire(s[2]!, s[4]!, s[6]!)
      p.etape(
        'La division en 8',
        'Tracez les deux bissectrices des diamètres, jusqu’au cercle des deux côtés.',
        'Comment partager un quart de cercle en deux ?',
        'Deux arcs égaux depuis deux points voisins du cercle se croisent sur la bissectrice. Prolongez-la à travers O.',
      )
      for (const [a, b] of [
        [A, s[2]!],
        [s[2]!, s[4]!],
      ] as const) {
        const q = pol(O, 1.25 * r, cap(O, a) + 45)
        p.coup(a, distance(a, q), [q], true)
        p.coup(b, distance(b, q), [q], true)
        p.ligne(O, q, r + 8, 4)
      }
      p.construire(s[1]!, s[3]!, s[5]!, s[7]!)
      p.etape('L’octogone', 'Tracez l’octogone en trait fort.', 'Combien de sommets, dans quel ordre ?', CONTOUR)
      p.polygone(...s)
    },
  },
  {
    id: 'decagone-inscrit',
    nom: 'Décagone inscrit',
    description: 'Un cercle partagé en dix.',
    enonce: 'Inscrivez dans le cercle un décagone régulier de sommet A.',
    retenir: 'Le côté du décagone est la plus grande partie du rayon coupé selon la section d’or.',
    source: 'Euclide, II.11 et IV.10',
    deduite: true,
    construire(h, p) {
      const { O, A, r, t } = cercleDonne(h, p)
      const s = reguliers(O, A, 10)
      const F = sectionDuRayon(p, O, A, r, t)
      p.etape(
        'Les dix sommets',
        'Reportez OF autour du cercle, à partir de A, dans les deux sens.',
        'Pourquoi partir dans les deux sens plutôt que de faire tout le tour ?',
        'Gardez l’ouverture OF. Avancez de proche en proche des deux côtés de A : les petites erreurs s’ajoutent moins.',
      )
      const c = p.prendre(O, F)
      p.coup(A, c, [s[1]!, s[9]!])
      for (const k of [1, 2, 3, 4]) {
        p.coup(s[k]!, c, [s[k + 1]!])
        if (k < 4) p.coup(s[10 - k]!, c, [s[9 - k]!])
      }
      p.construire(...s.slice(1))
      p.etape('Le décagone', 'Tracez le décagone en trait fort.', 'Combien de côtés faut-il repasser ?', CONTOUR)
      p.polygone(...s)
    },
  },
  {
    id: 'dodecagone-inscrit',
    nom: 'Dodécagone inscrit',
    description: 'Un cercle partagé en douze, avec son contour.',
    enonce: 'Inscrivez dans le cercle un dodécagone régulier de sommet A.',
    retenir:
      'Avec quatre fois deux coups de compas, sans changer l’ouverture, on obtient les huit points qui manquent.',
    source: 'Coey, « Divide a Circle Into 12 Equal Parts »',
    construire(h, p) {
      const { O, A, r } = cercleDonne(h, p)
      const s = reguliers(O, A, 12)
      p.etape(
        'Les deux diamètres',
        'Tracez le diamètre qui part de A et le diamètre perpendiculaire.',
        'Quels sommets sont faciles à placer ?',
        'Droite AO, puis trait d’équerre en O, jusqu’au cercle des deux côtés.',
      )
      diametre(p, O, A)
      p.perpendiculaire(O, O, A, r + 8, r + 8)
      p.construire(s[3]!, s[6]!, s[9]!)
      p.etape(
        'Les huit autres sommets',
        'Reportez le rayon de part et d’autre de chaque extrémité des diamètres.',
        'Quel angle correspond à un report du rayon ?',
        'Gardez l’ouverture OA. Un arc depuis chacune des quatre extrémités coupe le cercle deux fois.',
      )
      for (const k of [0, 3, 6, 9]) p.coup(s[k]!, O, [s[(k + 2) % 12]!, s[(k + 10) % 12]!])
      p.construire(...s.slice(1))
      p.etape(
        'Le dodécagone',
        'Tracez le dodécagone en trait fort.',
        'Les points sont-ils tous à la même distance de leurs voisins ?',
        CONTOUR,
      )
      p.polygone(...s)
    },
  },
  {
    id: 'etoile-5',
    nom: 'Étoile à cinq branches',
    description: 'Les diagonales d’un pentagone.',
    enonce: 'Le pentagone régulier est donné. Tracez le contour de l’étoile à cinq branches formée par ses diagonales.',
    retenir: 'Les cinq croisements intérieurs forment un nouveau pentagone régulier, plus petit et retourné.',
    source: 'Euclide, IV.11 (diagonales du pentagone)',
    deduite: true,
    construire(h, p) {
      const O = { x: 210, y: 155 }
      const s = reguliers(O, pol(O, h(120, 95, 128), h(90, 80, 100)), 5)
      s.forEach((q, i) => p.donner(segment(q, s[(i + 1) % 5]!)))
      const dedans = s.map((_, i) => dd(s[i]!, s[(i + 2) % 5]!, s[(i + 1) % 5]!, s[(i + 4) % 5]!))
      p.etape(
        'Les diagonales',
        'Tracez les cinq diagonales en trait fin.',
        'À quels sommets un sommet n’est-il pas encore relié ?',
        'Outil Segment : joignez chaque sommet aux deux sommets qui ne sont pas ses voisins.',
      )
      s.forEach((q, i) => p.ligne(q, s[(i + 2) % 5]!))
      p.construire(...dedans)
      p.etape(
        'Le contour de l’étoile',
        'Repassez en trait fort les dix segments du contour, sans l’intérieur.',
        'Où le contour change-t-il de direction ?',
        'Trait fort : d’une pointe au croisement voisin, puis à la pointe suivante. L’intérieur de l’étoile reste en trait fin.',
      )
      p.polygone(...s.flatMap((q, i) => [q, dedans[i]!]))
    },
  },
  {
    id: 'etoile-6',
    nom: 'Étoile à six branches',
    description: 'Deux triangles croisés.',
    enonce: 'Construisez dans le cercle le contour de l’étoile à six branches qui a une pointe en A.',
    retenir: 'L’étoile est faite de deux triangles équilatéraux, donc d’une division en 6.',
    source: 'Euclide, IV.15 et IV.2',
    deduite: true,
    construire(h, p) {
      const { O, A, r, t } = cercleDonne(h, p)
      const s = reguliers(O, A, 6)
      const dedans = s.map((_, k) => pol(O, r / Math.sqrt(3), t + 30 + 60 * k))
      p.etape(
        'La division en 6',
        'Partagez le cercle en 6 à partir de A.',
        'Quelle ouverture se reporte six fois ?',
        'Diamètre AO, puis reportez le rayon de part et d’autre de A et du point opposé.',
      )
      const G = diametre(p, O, A)
      p.coup(A, O, [s[1]!, s[5]!])
      p.coup(G, O, [s[2]!, s[4]!])
      p.construire(...s.slice(1))
      p.etape(
        'Les deux triangles',
        'Tracez en trait fin les deux triangles équilatéraux.',
        'Quels sommets faut-il joindre : les voisins, ou un sur deux ?',
        'Joignez un point sur deux, en partant de A, puis de son voisin.',
      )
      s.forEach((q, i) => p.ligne(q, s[(i + 2) % 6]!))
      p.construire(...dedans)
      p.etape(
        'Le contour de l’étoile',
        'Repassez le contour en trait fort, sans l’intérieur.',
        'Où le contour change-t-il de direction ?',
        'Trait fort : de chaque pointe au croisement voisin, puis à la pointe suivante.',
      )
      p.polygone(...s.flatMap((q, i) => [q, dedans[i]!]))
    },
  },
]
