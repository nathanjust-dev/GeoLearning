import { cercle, distance, segment, type Point } from '../geometrie/traits'
import { arcPar, cap, cc, dc, dd, entre, pied, pol, type Plan } from './plan'
import type { Trace } from './registre'

const milieuDe = (p: Plan, a: Point, b: Point): Point => {
  p.mediatrice(a, b, 4)
  return entre(a, b)
}

/** Tangentes communes à deux cercles : extérieures (sens 1) ou croisées (sens −1). */
function communes(p: Plan, h: (b: number, m: number, M: number) => number, sens: number) {
  const O = p.point('O', { x: 130, y: 150 })
  const Q = p.point('Q', { x: 130 + h(165, 155, 175), y: 150 })
  const [R, r] = sens > 0 ? [h(75, 65, 80), h(32, 25, 38)] : [h(48, 42, 52), h(30, 24, 34)]
  p.donner(cercle(O, R))
  p.donner(cercle(Q, r))
  const aux = R - sens * r
  const [E, F, G] = [pol(O, R, 0), pol(Q, r, 180), pol(O, aux, 0)]
  p.etape(
    'Le cercle auxiliaire',
    sens > 0
      ? 'Tracez OQ, puis un cercle de centre O dont le rayon est la différence des deux rayons.'
      : 'Tracez OQ, puis un cercle de centre O dont le rayon est la somme des deux rayons.',
    'Que devient la tangente si le petit cercle se réduit à son centre Q ?',
    `Sur OQ, à partir du premier cercle, reportez le rayon du second ${sens > 0 ? 'vers O' : 'vers Q'}. Tracez le cercle de centre O qui passe par ce point.`,
  )
  p.ligne(O, Q)
  p.coup(E, p.prendre(Q, F), [G])
  p.cercle(O, G)
  p.construire(G)
  const M = entre(O, Q)
  const [U, V] = [90, -90].map((a) => cc(O, aux, M, distance(O, M), pol(O, 100, a))) as [Point, Point]
  p.etape(
    'Les contacts sur le cercle auxiliaire',
    'Construisez les points où les tangentes menées de Q touchent le cercle auxiliaire.',
    'Quel cercle donne des angles droits sur OQ ?',
    'Construisez le milieu de OQ, puis le cercle de diamètre OQ : il coupe le cercle auxiliaire aux deux points cherchés.',
  )
  milieuDe(p, O, Q)
  p.cercle(M, O)
  p.construire(U, V)
  const couples = [U, V].map((u) => {
    const a = cap(O, u)
    return [pol(O, R, a), pol(Q, sens * r, a)] as [Point, Point]
  })
  p.etape(
    'Les points de contact',
    'Trouvez les points de contact sur les deux cercles donnés.',
    'Quelle est la direction des rayons qui arrivent aux points de contact ?',
    'Les droites menées de O par les deux points précédents coupent le premier cercle aux contacts. Reportez ensuite, depuis chacun, la distance de Q au point du cercle auxiliaire : vous arrivez sur le second cercle.',
  )
  couples.forEach(([t, s], i) => {
    const u = [U, V][i]!
    p.ligne(O, u, 0, R - aux > 0 ? R - aux + 8 : 0)
    p.coup(t, p.prendre(u, Q), [s])
  })
  p.construire(...couples.flat())
  p.etape(
    'Les tangentes',
    'Tracez les deux tangentes en trait fort, d’un point de contact à l’autre.',
    'Quels contacts vont ensemble ?',
    'Trait fort, outil Segment : joignez les deux contacts obtenus par la même construction.',
  )
  p.tracer(...couples.map(([a, b]) => segment(a, b)))
}

export const CERCLES: Trace[] = [
  {
    id: 'tangentes-point',
    nom: 'Tangentes depuis un point',
    description: 'Les deux tangentes menées d’un point extérieur.',
    enonce: 'Construisez les deux tangentes au cercle de centre O qui passent par P.',
    retenir:
      'Au point de contact, l’angle est droit : les contacts sont donc sur le cercle de diamètre OP. Les deux tangentes ont la même longueur.',
    source: 'Euclide, III.31 et III.18 ; III.17 donne une autre construction',
    deduite: true,
    construire(h, p) {
      const O = p.point('O', { x: 140, y: 150 })
      const R = h(65, 50, 75)
      const P = p.point('P', pol(O, h(200, 170, 220), h(10, -10, 15)))
      p.donner(cercle(O, R))
      const M = entre(O, P)
      const [T, U] = [90, -90].map((a) => cc(O, R, M, distance(O, M), pol(O, 100, a))) as [Point, Point]
      p.etape(
        'Le milieu de OP',
        'Tracez OP et construisez son milieu.',
        'Quel angle font la tangente et le rayon ?',
        'Tracez le segment OP, puis sa médiatrice.',
      )
      p.ligne(O, P)
      milieuDe(p, O, P)
      p.construire(M)
      p.etape(
        'Les points de contact',
        'Tracez le cercle de diamètre OP : il coupe le cercle donné aux deux contacts.',
        'Où sont tous les points qui voient OP sous un angle droit ?',
        'Cercle de centre le milieu, passant par O.',
      )
      p.cercle(M, O)
      p.construire(T, U)
      p.etape(
        'Les tangentes',
        'Tracez les deux tangentes en trait fort, de P aux contacts.',
        'Combien de tangentes partent d’un point extérieur ?',
        'Trait fort, outil Segment : P à un contact, puis P à l’autre.',
      )
      p.tracer(segment(P, T), segment(P, U))
    },
  },
  {
    id: 'tangentes-communes-ext',
    nom: 'Tangentes communes extérieures',
    description: 'La courroie autour de deux poulies.',
    enonce: 'Construisez les deux tangentes communes extérieures aux cercles de centres O et Q.',
    retenir: 'On ramène le problème à une tangente menée d’un point, en retirant le petit rayon aux deux cercles.',
    source: 'Euclide, III.17, III.18 et III.31',
    deduite: true,
    construire: (h, p) => communes(p, h, 1),
  },
  {
    id: 'tangentes-communes-int',
    nom: 'Tangentes communes croisées',
    description: 'La courroie croisée.',
    enonce: 'Construisez les deux tangentes communes aux cercles de centres O et Q qui se croisent entre eux.',
    retenir:
      'Même raisonnement que pour la courroie droite, mais en ajoutant les deux rayons au lieu de les soustraire.',
    source: 'Euclide, III.17, III.18 et III.31',
    deduite: true,
    construire: (h, p) => communes(p, h, -1),
  },
  {
    id: 'cercle-circonscrit',
    nom: 'Cercle circonscrit',
    description: 'Le cercle qui passe par trois sommets.',
    enonce: 'Construisez le cercle qui passe par les trois sommets du triangle ABC.',
    retenir: 'Le centre est à égale distance des trois sommets : il est au croisement des médiatrices.',
    source: 'Euclide, IV.5 ; Coey, « Draw an Arc Through Three Points »',
    construire(h, p) {
      const O = { x: 210, y: 150 }
      const R = h(120, 100, 130)
      const [A, B, C] = [
        p.point('A', pol(O, R, h(205, 195, 215))),
        p.point('B', pol(O, R, h(-30, -40, -20))),
        p.point('C', pol(O, R, h(75, 65, 95))),
      ]
      for (const [a, b] of [
        [A, B],
        [B, C],
        [C, A],
      ] as const)
        p.donner(segment(a, b))
      const vers = (a: Point, b: Point) => {
        // Côté du centre par rapport à ab, pour ne prolonger la médiatrice que de ce côté.
        const haut = distance(pol(entre(a, b), 1, cap(a, b) + 90), O) < distance(entre(a, b), O)
        const l = Math.max(4, distance(O, entre(a, b)) - 0.46 * distance(a, b) + 10)
        p.mediatrice(a, b, haut ? 4 : l, haut ? l : 4)
      }
      p.etape(
        'Le centre',
        'Construisez les médiatrices de deux côtés : elles se croisent au centre.',
        'Où sont les points situés à égale distance de deux sommets ?',
        'Deux arcs égaux depuis les bouts d’un côté, puis la droite par leurs croisements. Recommencez sur un autre côté.',
      )
      vers(A, B)
      vers(B, C)
      p.construire(O)
      p.etape(
        'Le cercle',
        'Tracez le cercle en trait fort.',
        'Quel sommet donne le rayon ?',
        'Trait fort, outil Cercle : cliquez le centre, puis un sommet.',
      )
      p.tracer(cercle(O, R))
    },
  },
  {
    id: 'cercle-inscrit',
    nom: 'Cercle inscrit',
    description: 'Le plus grand cercle dans un triangle.',
    enonce: 'Construisez le cercle qui touche les trois côtés du triangle ABC.',
    retenir:
      'Le centre est à égale distance des trois côtés : il est au croisement des bissectrices. Le rayon se mesure perpendiculairement à un côté.',
    source: 'Euclide, IV.4',
    construire(h, p) {
      const A = p.point('A', { x: 90, y: 255 })
      const B = p.point('B', { x: 90 + h(250, 220, 260), y: 255 })
      const C = p.point('C', { x: h(170, 140, 230), y: h(50, 40, 70) })
      const [a, b, c] = [distance(B, C), distance(C, A), distance(A, B)]
      for (const [u, v] of [
        [A, B],
        [B, C],
        [C, A],
      ] as const)
        p.donner(segment(u, v))
      const s = a + b + c
      const O = { x: (a * A.x + b * B.x + c * C.x) / s, y: (a * A.y + b * B.y + c * C.y) / s }
      const T = pied(O, A, B)
      p.etape(
        'Le centre',
        'Tracez les bissectrices des angles A et B : elles se croisent au centre.',
        'Où sont les points situés à égale distance de deux côtés ?',
        'Un arc depuis le sommet, puis deux arcs égaux depuis ses croisements avec les côtés. Recommencez à l’autre sommet.',
      )
      p.bissectrice(A, B, C, distance(A, O) + 15, 60)
      p.bissectrice(B, A, C, distance(B, O) + 15, 60)
      p.construire(O)
      p.etape(
        'Le point de contact',
        'Abaissez du centre la perpendiculaire à AB.',
        'Comment mesure-t-on la distance d’un point à une droite ?',
        'Outil Trait d’équerre : cliquez AB, puis le centre, puis descendez jusqu’à AB.',
      )
      p.perpendiculaire(O, B, A, distance(O, T) + 4)
      p.construire(T)
      p.etape(
        'Le cercle',
        'Tracez le cercle en trait fort.',
        'Quel est son rayon ?',
        'Trait fort, outil Cercle : cliquez le centre, puis le pied de la perpendiculaire.',
      )
      p.tracer(cercle(O, distance(O, T)))
    },
  },
  {
    id: 'milieu-arc',
    nom: 'Milieu d’un arc',
    description: 'Partager un arc en deux.',
    enonce: 'Construisez le milieu de l’arc AB. Son centre n’est pas donné.',
    retenir: 'La médiatrice de la corde coupe l’arc en son milieu. Elle passe aussi par le centre.',
    source: 'Euclide, III.30 ; Coey, « Bisect an Arc »',
    construire(h, p) {
      const O = { x: 210, y: 225 }
      const [R, d] = [h(150, 130, 165), h(60, 40, 65)]
      const s = h(0, -10, 10)
      const [A, B] = [p.point('A', pol(O, R, 90 + d + s)), p.point('B', pol(O, R, 90 - d + s))]
      const M = pol(O, R, 90 + s)
      p.donner(arcPar(O, A, B, M))
      const l = distance(A, B)
      p.etape(
        'Le milieu',
        'Construisez le point de l’arc situé à égale distance de A et de B.',
        'Quelle droite est à égale distance de A et de B ?',
        'Deux arcs de même ouverture depuis A et B, puis la droite par leurs croisements. Elle coupe l’arc au milieu.',
      )
      p.mediatrice(A, B, 4, Math.max(4, distance(M, entre(A, B)) - 0.46 * l + 8))
      p.construire(M)
      p.marquer([M], 90 + s, 16)
    },
  },
  {
    id: 'arc-capable',
    nom: 'Arc capable',
    description: 'Tous les points qui voient AB sous un même angle.',
    enonce: 'Construisez au-dessus de AB l’arc d’où l’on voit AB sous l’angle de sommet S.',
    retenir:
      'Depuis n’importe quel point de cet arc, l’angle sous lequel on voit AB est le même. Le demi-cercle en est le cas à 90°.',
    source: 'Euclide, III.33',
    construire(h, p) {
      const a = h(60, 50, 75)
      const S = p.point('S', { x: 35, y: 100 })
      const [u, v] = [pol(S, 75, 0), pol(S, 75, a)]
      p.donner(segment(S, u))
      p.donner(segment(S, v))
      const A = p.point('A', { x: 170, y: 205 })
      const B = p.point('B', { x: 170 + h(140, 120, 150), y: 205 })
      p.donner(segment(A, B))
      const M = entre(A, B)
      const O = dd(A, pol(A, 100, 90 - a), M, pol(M, 100, 90))
      p.etape(
        'La tangente en A',
        'Reportez l’angle de sommet S au point A, au-dessous de AB.',
        'Quel angle font la corde AB et la tangente en A ?',
        'Le même arc depuis S et depuis A, puis l’écartement des côtés, reporté sous AB.',
      )
      const Q = p.report(S, u, v, A, B, -1, 80, 55)
      p.construireSur(A, Q)
      p.etape(
        'Le centre',
        'Élevez en A la perpendiculaire à cette tangente. Elle croise la médiatrice de AB au centre.',
        'Sur quelles deux droites se trouve le centre ?',
        'Trait d’équerre sur la tangente, en A, vers le haut. Puis médiatrice de AB, prolongée jusqu’à elle.',
      )
      p.perpendiculaire(A, A, Q, distance(A, O) + 12)
      p.mediatrice(A, B, 4, 20)
      p.construire(O)
      p.etape(
        'L’arc',
        'Tracez l’arc en trait fort, de A à B, au-dessus de AB.',
        'Quelle partie du cercle est du bon côté ?',
        'Trait fort, outil Arc : le centre, puis B, puis A en passant par le haut.',
      )
      p.tracer(arcPar(O, B, A, pol(O, 1, 90)))
    },
  },
  {
    id: 'cercle-tangent',
    nom: 'Cercle tangent à une droite',
    description: 'Un contact imposé et un point de passage.',
    enonce: 'Construisez le cercle qui touche la droite au point T et qui passe par Q.',
    retenir:
      'Deux conditions donnent deux droites, et leur croisement donne le centre. C’est la clé de tous les raccordements.',
    source: 'Euclide, III.19 et IV.5',
    deduite: true,
    construire(h, p) {
      const T = p.point('T', { x: h(180, 150, 200), y: 260 })
      const Q = p.point('Q', { x: T.x + h(90, 70, 100), y: 260 - h(130, 105, 145) })
      const X = { x: 395, y: 260 }
      p.donner(segment({ x: 30, y: 260 }, X))
      const m = entre(T, Q)
      const O = dd(T, pol(T, 100, 90), m, pol(m, 100, cap(T, Q) + 90))
      p.etape(
        'La perpendiculaire en T',
        'Élevez en T la perpendiculaire à la droite.',
        'Sur quelle droite se trouve le centre, si le cercle touche la droite en T ?',
        'Outil Trait d’équerre : cliquez la droite, puis T, puis montez.',
      )
      p.perpendiculaire(T, T, X, distance(T, O) + 25)
      p.construireSur(T, O)
      p.etape(
        'Le centre',
        'Construisez la médiatrice de TQ : elle coupe la perpendiculaire au centre.',
        'À quelles distances de T et de Q se trouve le centre ?',
        'Deux arcs égaux depuis T et Q, puis la droite par leurs croisements.',
      )
      p.mediatrice(T, Q, 4, 12)
      p.construire(O)
      p.etape(
        'Le cercle',
        'Tracez le cercle en trait fort.',
        'Par quels points doit-il passer ?',
        'Trait fort, outil Cercle : le centre, puis T.',
      )
      p.tracer(cercle(O, distance(O, T)))
    },
  },
]

const ARC = 'Trait fort, outil Arc : cliquez le centre, puis un point de contact, puis l’autre.'

export const RACCORDEMENTS: Trace[] = [
  {
    id: 'raccord-angle',
    nom: 'Raccord d’un angle quelconque',
    description: 'Arrondir un angle aigu ou obtus.',
    enonce: 'Raccordez les deux côtés de l’angle de sommet S par un arc du rayon demandé.',
    retenir: 'Le centre est à la distance R des deux droites : il est au croisement de deux parallèles.',
    source: 'Euclide, III.18 et I.31',
    deduite: true,
    construire(h, p) {
      const S = p.point('S', { x: 90, y: 245 })
      const R = h(40, 30, 50)
      const tire = h(65, 55, 115)
      // L'angle droit est déjà vu au niveau « Raccordement d’équerre ».
      const a = Math.abs(tire - 90) < 5 ? 80 : tire
      p.precision = `Rayon : ${R} mm.`
      const [u, v] = [pol(S, 280, 0), pol(S, 210, a)]
      p.donner(segment(S, u))
      p.donner(segment(S, v))
      p.etape(
        'Le centre',
        'Tracez deux parallèles aux côtés, à la distance R, à l’intérieur de l’angle.',
        'À quelle distance de chaque côté se trouve le centre ?',
        'Élevez une perpendiculaire à un côté, reportez-y le rayon, puis menez la parallèle à l’équerre. Faites de même pour l’autre côté.',
      )
      const c = p.aDistance(S, u, R, 1, 0.72)
      const d = p.aDistance(S, v, R, -1, 0.8)
      const O = dd(...c, ...d)
      p.construire(O)
      p.etape(
        'Les points de contact',
        'Abaissez du centre la perpendiculaire à chaque côté.',
        'Où l’arc commence-t-il exactement ?',
        'Outil Trait d’équerre : cliquez un côté, puis le centre, puis allez jusqu’au côté.',
      )
      const [T, U] = [pied(O, S, u), pied(O, S, v)]
      p.perpendiculaire(O, u, S, R + 4)
      p.perpendiculaire(O, S, v, R + 4)
      p.construire(T, U)
      p.etape(
        'L’arc',
        'Tracez l’arc en trait fort, d’un contact à l’autre.',
        'Quelle partie du cercle regarde le sommet ?',
        ARC,
      )
      p.tracer(arcPar(O, T, U, S))
    },
  },
  {
    id: 'raccord-droite-cercle',
    nom: 'Raccord droite et cercle',
    description: 'Relier une droite à un cercle par un congé.',
    enonce:
      'Raccordez la droite et le cercle de centre O, à droite de celui-ci, par un arc du rayon demandé, extérieur au cercle.',
    retenir:
      'Quand deux cercles se touchent par l’extérieur, la distance de leurs centres est la somme des rayons, et le contact est sur la ligne des centres.',
    source: 'Euclide, III.12 et III.18',
    deduite: true,
    construire(h, p) {
      const [y, r, R] = [250, h(40, 30, 45), h(60, 50, 70)]
      p.precision = `Rayon : ${r} mm.`
      const O = p.point('O', { x: 130, y: y - h(75, 55, 85) })
      const [a, b] = [
        { x: 30, y },
        { x: 395, y },
      ]
      p.donner(cercle(O, R))
      p.donner(segment(a, b))
      const E = pol(O, R, 0)
      const F = pol(O, R + r, 0)
      p.etape(
        'Le centre',
        'Construisez le centre : il est à la distance r de la droite et à la distance R + r de O.',
        'De quoi le centre doit-il être à égale distance ?',
        'Menez la parallèle à la droite à la distance r. Prolongez un rayon du cercle de la longueur r, puis tracez l’arc de centre O qui passe par ce point.',
      )
      const c = p.aDistance(a, b, r, 1, 0.75)
      const C = dc(...c, O, R + r, { x: 400, y: y - r })
      p.geste(segment(O, pol(O, R + r + 6, 0)), [O], true)
      p.coup(E, r, [F])
      p.coup(O, F, [C])
      p.construire(C)
      p.etape(
        'Les points de contact',
        'Joignez les centres, puis abaissez la perpendiculaire à la droite.',
        'Où se touchent deux cercles tangents ?',
        'Le segment de O au centre coupe le cercle au premier contact. Le trait d’équerre donne le second.',
      )
      const [T, U] = [pol(O, R, cap(O, C)), pied(C, a, b)]
      p.ligne(O, C)
      p.perpendiculaire(C, b, a, r + 4)
      p.construire(T, U)
      p.etape(
        'L’arc',
        'Tracez l’arc de raccord en trait fort, d’un contact à l’autre.',
        'De quel côté l’arc est-il creux ?',
        ARC,
      )
      p.tracer(arcPar(C, T, U, pol(C, r, (cap(C, O) + 270) / 2)))
    },
  },
  {
    id: 'raccord-cercles-ext',
    nom: 'Raccord extérieur de deux cercles',
    description: 'Un arc creux entre deux ronds.',
    enonce:
      'Raccordez par le haut les cercles de centres O et Q par un arc creux du rayon demandé, qui les touche tous les deux par l’extérieur.',
    retenir: 'On ajoute le rayon du raccord à chacun des deux rayons.',
    source: 'Euclide, III.12',
    deduite: true,
    construire(h, p) {
      const [R, r, k] = [h(55, 45, 60), h(38, 30, 42), h(70, 60, 80)]
      p.precision = `Rayon : ${k} mm.`
      const O = p.point('O', { x: 120, y: 205 })
      const Q = p.point('Q', { x: 120 + h(165, 150, 175), y: 205 })
      p.donner(cercle(O, R))
      p.donner(cercle(Q, r))
      const [E, F, G, H] = [pol(O, R, 0), pol(O, R + k, 0), pol(Q, r, 180), pol(Q, r + k, 180)]
      const C = cc(O, R + k, Q, r + k, { x: 200, y: 0 })
      p.etape(
        'Le centre',
        'Construisez, au-dessus de OQ, le centre situé à R + k de O et à r + k de Q, où k est le rayon demandé.',
        'À quelle distance sont les centres de deux cercles qui se touchent par l’extérieur ?',
        'Tracez OQ. À partir de chaque cercle, reportez-y le rayon demandé vers l’extérieur, puis tracez l’arc de centre O et l’arc de centre Q qui passent par ces points.',
      )
      p.ligne(O, Q)
      p.coup(E, k, [F])
      p.coup(G, k, [H])
      p.coup(O, F, [C])
      p.coup(Q, H, [C])
      p.construire(C)
      p.etape(
        'Les points de contact',
        'Joignez ce centre à O et à Q.',
        'Où se touchent deux cercles tangents ?',
        'Chaque segment coupe le cercle donné au point de contact.',
      )
      const [T, U] = [pol(O, R, cap(O, C)), pol(Q, r, cap(Q, C))]
      p.ligne(O, C)
      p.ligne(Q, C)
      p.construire(T, U)
      p.etape(
        'L’arc',
        'Tracez l’arc de raccord en trait fort, d’un contact à l’autre.',
        'Quelle partie du cercle est entre les deux ronds ?',
        ARC,
      )
      p.tracer(arcPar(C, T, U, entre(O, Q)))
    },
  },
  {
    id: 'raccord-cercles-int',
    nom: 'Raccord enveloppant',
    description: 'Un arc bombé qui coiffe deux ronds.',
    enonce:
      'Raccordez par le haut les cercles de centres O et Q par un arc bombé du rayon demandé, qui les contient tous les deux.',
    retenir: 'Quand un cercle en contient un autre, la distance des centres est la différence des rayons.',
    source: 'Euclide, III.11',
    deduite: true,
    construire(h, p) {
      const [R, r, k] = [h(50, 42, 55), h(35, 28, 40), h(170, 160, 180)]
      p.precision = `Rayon : ${k} mm.`
      const O = p.point('O', { x: 130, y: 130 })
      const Q = p.point('Q', { x: 130 + h(150, 140, 165), y: 130 })
      p.donner(cercle(O, R))
      p.donner(cercle(Q, r))
      // Le rayon demandé se reporte depuis le bord opposé du cercle, en passant par son centre.
      const [E, F, G, H] = [pol(O, R, 180), pol(O, k - R, 0), pol(Q, r, 0), pol(Q, k - r, 180)]
      const C = cc(O, k - R, Q, k - r, { x: 200, y: 400 })
      p.etape(
        'Le centre',
        'Construisez, au-dessous de OQ, le centre situé à k − R de O et à k − r de Q, où k est le rayon demandé.',
        'À quelle distance sont les centres quand un cercle en contient un autre ?',
        'Tracez la droite OQ. Depuis le bord extérieur de chaque cercle, reportez-y le rayon demandé en passant par le centre : la distance du centre au point obtenu est la différence cherchée. Tracez alors les deux arcs de centres O et Q.',
      )
      p.ligne(O, Q, R + 6, r + 6)
      p.coup(E, k, [F])
      p.coup(G, k, [H])
      p.coup(O, F, [C])
      p.coup(Q, H, [C])
      p.construire(C)
      p.etape(
        'Les points de contact',
        'Tracez les droites qui joignent ce centre à O et à Q, jusqu’au bord extérieur des cercles.',
        'De quel côté de O se trouve le contact ?',
        'Prolongez chaque droite au-delà de O et de Q : elle coupe le cercle au contact.',
      )
      const [T, U] = [pol(O, R, cap(C, O)), pol(Q, r, cap(C, Q))]
      p.ligne(C, O, 0, R + 8)
      p.ligne(C, Q, 0, r + 8)
      p.construire(T, U)
      p.etape(
        'L’arc',
        'Tracez l’arc en trait fort, d’un contact à l’autre, au-dessus des deux cercles.',
        'Quelle partie du cercle coiffe les deux ronds ?',
        ARC,
      )
      p.tracer(arcPar(C, T, U, pol(C, 1, 90)))
    },
  },
  {
    id: 'doucine',
    nom: 'Doucine',
    description: 'Une courbe en S entre deux parallèles.',
    enonce:
      'Reliez A et B par deux arcs égaux de sens contraire, qui se rejoignent au milieu de AB. En A et en B, ils touchent les droites données.',
    retenir:
      'Au changement de sens, les deux centres et le point de jonction sont alignés : la courbe ne fait pas d’angle.',
    source: 'Euclide, III.12, III.19 et IV.5',
    deduite: true,
    construire(h, p) {
      const [L, H] = [h(150, 135, 160), h(95, 80, 105)]
      const A = p.point('A', { x: 130, y: 195 })
      const B = p.point('B', { x: 130 + L, y: 195 - H })
      const [a, b] = [
        { x: 30, y: A.y },
        { x: 395, y: B.y },
      ]
      p.donner(segment(a, A))
      p.donner(segment(B, b))
      const J = entre(A, B)
      const r = distance(A, J) ** 2 / (2 * (A.y - J.y))
      const [C, D] = [pol(A, r, 90), pol(B, r, -90)]
      p.etape(
        'Le point de jonction',
        'Tracez AB et construisez son milieu.',
        'Où les deux arcs changent-ils de sens ?',
        'Segment AB, puis médiatrice.',
      )
      p.ligne(A, B)
      milieuDe(p, A, B)
      p.construire(J)
      p.etape(
        'Les deux centres',
        'Construisez les centres : l’un au-dessus de A, l’autre au-dessous de B.',
        'Quelles deux conditions fixent chaque centre ?',
        'Chaque centre est sur la perpendiculaire à la droite donnée, en A ou en B, et sur la médiatrice du demi-segment.',
      )
      p.perpendiculaire(A, a, A, r + 10)
      p.perpendiculaire(B, B, b, 0, r + 10)
      const l = distance(A, J)
      const loin = Math.max(4, distance(C, entre(A, J)) - 0.46 * l + 8)
      p.mediatrice(A, J, 4, loin)
      p.mediatrice(J, B, loin, 4)
      p.construire(C, D)
      p.etape(
        'La doucine',
        'Tracez les deux arcs en trait fort.',
        'Où finit le premier arc ?',
        'Trait fort, outil Arc : premier centre, A, milieu. Puis second centre, milieu, B.',
      )
      p.tracer(arcPar(C, A, J, pied(entre(A, J), A, a)), arcPar(D, J, B, { x: entre(J, B).x, y: B.y }))
    },
  },
  {
    id: 'oblong',
    nom: 'Trou oblong',
    description: 'Deux demi-cercles et deux droites.',
    enonce: 'Tracez le contour du trou oblong de centres O et Q, au rayon demandé.',
    retenir: 'Un trou oblong se cote par l’entraxe et la largeur. La largeur est deux fois le rayon.',
    source: 'Euclide, III.18',
    deduite: true,
    construire(h, p) {
      const r = h(45, 35, 60)
      p.precision = `Rayon : ${r} mm.`
      const O = p.point('O', { x: 130, y: 150 })
      const Q = p.point('Q', { x: 130 + h(160, 130, 170), y: 150 })
      p.donner(segment(O, Q))
      const [A, B, C, D] = [pol(O, r, 90), pol(Q, r, 90), pol(Q, r, -90), pol(O, r, -90)]
      p.etape(
        'Les quatre points de contact',
        'Élevez en O et en Q la perpendiculaire à OQ, puis reportez-y le rayon des deux côtés.',
        'Où un demi-cercle rejoint-il la droite sans faire d’angle ?',
        'Trait d’équerre en O et en Q, des deux côtés, puis un cercle du rayon demandé depuis chaque centre.',
      )
      p.perpendiculaire(O, O, Q, r + 10, r + 10)
      p.perpendiculaire(Q, O, Q, r + 10, r + 10)
      p.cercle(O, r)
      p.cercle(Q, r)
      p.construire(A, B, C, D)
      p.etape(
        'Le contour',
        'Tracez en trait fort les deux droites et les deux demi-cercles extérieurs.',
        'Quelles moitiés des cercles faut-il garder ?',
        'Trait fort : deux segments, puis deux arcs. Chaque arc part d’un contact et finit à l’autre, par l’extérieur.',
      )
      p.tracer(segment(A, B), arcPar(Q, B, C, pol(Q, r, 0)), segment(C, D), arcPar(O, D, A, pol(O, r, 180)))
    },
  },
  {
    id: 'plaque-arrondie',
    nom: 'Plaque à coins arrondis',
    description: 'Quatre raccords d’équerre.',
    enonce: 'Arrondissez les quatre coins de la plaque au rayon demandé, puis tracez le contour complet.',
    retenir:
      'Dans un angle droit, le contact est à la distance R du coin. Attention, ce n’est vrai que pour un angle droit.',
    source: 'Euclide, III.18 et I.46',
    deduite: true,
    construire(h, p) {
      const [l, H, r] = [h(260, 220, 300), h(180, 150, 200), h(35, 25, 50)]
      p.precision = `Rayon : ${r} mm.`
      const [x, y] = [210 - l / 2, 148 + H / 2]
      const s = [
        { x, y },
        { x: x + l, y },
        { x: x + l, y: y - H },
        { x, y: y - H },
      ] as [Point, Point, Point, Point]
      s.forEach((q, i) => p.donner(segment(q, s[(i + 1) % 4]!)))
      // Pour chaque coin : contact sur le côté qui arrive, contact sur le côté qui part, centre.
      const coins = s.map((q, i) => {
        const [avant, apres] = [pol(q, r, 90 * i + 90), pol(q, r, 90 * i)]
        return { q, avant, apres, centre: { x: avant.x + apres.x - q.x, y: avant.y + apres.y - q.y } }
      })
      p.etape(
        'Les points de contact',
        'Reportez le rayon sur les deux côtés, à partir de chaque coin.',
        'À quelle distance du coin l’arc touche-t-il les côtés ?',
        'Imposez le rayon, puis tracez un arc de centre chaque coin : il coupe les deux côtés.',
      )
      for (const c of coins) p.coup(c.q, r, [c.avant, c.apres])
      p.construire(...coins.flatMap((c) => [c.avant, c.apres]))
      p.etape(
        'Les quatre centres',
        'Avec la même ouverture, construisez le centre de chaque arrondi.',
        'Quelle figure forment le coin, les contacts et le centre ?',
        'Un arc depuis chacun des deux contacts : leur croisement à l’intérieur est le centre.',
      )
      for (const c of coins) {
        p.coup(c.avant, r, [c.centre])
        p.coup(c.apres, r, [c.centre])
      }
      p.construire(...coins.map((c) => c.centre))
      p.etape(
        'Le contour',
        'Tracez le contour en trait fort : quatre droites et quatre arcs.',
        'Les coins d’origine font-ils partie du résultat ?',
        'Trait fort : chaque segment va d’un contact au suivant, chaque arc relie les deux contacts d’un coin.',
      )
      p.tracer(
        ...coins.flatMap((c, i) => [
          arcPar(c.centre, c.avant, c.apres, c.q),
          segment(c.apres, coins[(i + 1) % 4]!.avant),
        ]),
      )
    },
  },
]
