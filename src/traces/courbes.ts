import { arc, courbe, distance, segment, type Point } from '../geometrie/traits'
import { arcPar, cap, cc, cotes, dd, entre, pol, type Plan } from './plan'
import type { Hasard, Trace } from './registre'

const COURBE = 'Outil Courbe : cliquez les points dans l’ordre, avec le carré vert, puis terminez par un double-clic.'
const ARCS = 'Outil Arc : pour chaque arc, le centre, le début, puis la fin.'
const demiCercle = (c: Point, r: number) => arc(c, r, -Math.PI - 0.03, Math.PI + 0.06)

/** Les deux axes d'une ellipse, donnés, de centre C. */
function axes(p: Plan, C: Point, a: number, b: number) {
  p.point('C', C)
  const [A, A2] = [p.point('A', pol(C, a, 180)), p.point('A′', pol(C, a, 0))]
  const [B, B2] = [p.point('B', pol(C, b, 90)), p.point('B′', pol(C, b, -90))]
  p.donner(segment(A, A2))
  p.donner(segment(B, B2))
  return { A, A2, B, B2 }
}

export const OVALES: Trace[] = [
  {
    id: 'ellipse-cercles',
    nom: 'Ellipse par deux cercles',
    description: 'La vraie ellipse, point par point.',
    enonce: 'Construisez l’ellipse d’axes AA′ et BB′, à l’aide de deux cercles de centre C partagés en 12.',
    retenir:
      'Une ellipse est un cercle aplati. C’est ce que l’on voit quand on coupe un tube en biais : la construction sert donc aux vues de viroles coupées.',
    source: 'Encyclopædia Britannica, 1911, « Ellipse », construction 1 (b)',
    construire(h, p) {
      const C = { x: 210, y: 148 }
      const a = h(130, 115, 138)
      const tire = h(70, 60, 85)
      // Sans cet écart, une horizontale passerait presque par un point du grand cercle : deux croisements
      // trop proches pour être cliqués.
      const b = Math.abs(tire * Math.sin(Math.PI / 3) - a / 2) < 3 ? tire + 8 : tire
      const { A, A2, B, B2 } = axes(p, C, a, b)
      const G = (t: number) => pol(C, a, t)
      const S = (t: number) => pol(C, b, t)
      const E = (t: number): Point => ({ x: G(t).x, y: S(t).y })
      p.etape(
        'Les deux cercles',
        'Tracez le cercle de diamètre AA′ et le cercle de diamètre BB′.',
        'Quel est leur centre commun ?',
        'Outil Cercle : C puis A, ensuite C puis B.',
      )
      p.cercle(C, A)
      p.cercle(C, B)
      const [H, K] = [G(90), G(-90)]
      p.ligne(B2, B, a - b + 5, a - b + 5)
      p.construire(H, K)
      p.etape(
        'Les 12 rayons',
        'Partagez le grand cercle en 12 et tracez les diamètres qui joignent les points opposés.',
        'Quelle ouverture partage un cercle en 6, puis en 12 ?',
        'Prolongez BB′ jusqu’au grand cercle. Reportez le rayon CA depuis A, A′ et ces deux extrémités, puis joignez les points opposés : les diamètres coupent aussi le petit cercle.',
      )
      for (const [c, t] of [
        [A, 180],
        [A2, 0],
        [H, 90],
        [K, -90],
      ] as const)
        p.coup(c, distance(C, A), [G(t + 60), G(t - 60)])
      for (const t of [30, 60, 120, 150]) p.ligne(G(t), G(t + 180))
      const T = [30, 60, 120, 150, 210, 240, 300, 330]
      p.construire(...T.map(G), ...T.map(S))
      p.etape(
        'Les points de l’ellipse',
        'Menez les verticales par les points du grand cercle et les horizontales par ceux du petit. Chaque rayon donne un point.',
        'Quel cercle donne la largeur, et lequel donne la hauteur ?',
        'Joignez les points du grand cercle situés l’un au-dessus de l’autre, et prolongez les horizontales du petit. Pour un même rayon, les deux lignes se croisent sur l’ellipse.',
      )
      for (const t of [30, 60, 120, 150]) p.ligne(G(t), G(-t))
      for (const t of [30, 60, -30, -60]) p.ligne(S(180 - t), S(t), (a - b) * Math.cos((t * Math.PI) / 180) + 4)
      p.construire(...T.map(E))
      p.etape(
        'L’ellipse',
        'Tracez l’ellipse par les douze points, bouts des axes compris.',
        'Par quels quatre points l’ellipse passe-t-elle forcément ?',
        COURBE.replace('par un double-clic', 'en cliquant de nouveau le premier'),
      )
      const tour = [A2, E(30), E(60), B, E(120), E(150), A, E(210), E(240), B2, E(300), E(330), A2]
      p.tracer(courbe(tour))
    },
  },
  {
    id: 'ellipse-rectangle',
    nom: 'Ellipse dans un rectangle',
    description: 'Des droites seulement, puis la courbe.',
    enonce:
      'Construisez l’ellipse inscrite dans le rectangle, dont AA′ et BB′ sont les axes, en croisant des droites.',
    retenir:
      'Les droites de même numéro, menées des deux bouts du petit axe, se croisent sur l’ellipse. Plus il y a de divisions, plus la courbe est facile à tracer.',
    source: 'Kittredge, The New Metal Worker Pattern Book, « The Ellipse », § 71',
    construire(h, p) {
      const C = { x: 210, y: 148 }
      const [a, b] = [4 * h(32, 30, 34), 4 * h(18, 16, 20)]
      const { A, A2, B, B2 } = axes(p, C, a, b)
      const coins = [
        { x: C.x - a, y: C.y - b },
        { x: C.x + a, y: C.y - b },
        { x: C.x + a, y: C.y + b },
        { x: C.x - a, y: C.y + b },
      ]
      for (const c of cotes(coins)) p.donner(c)
      p.precision = `CA mesure ${a} mm et CB mesure ${b} mm.`
      // Numéros 1, 2, 3 comptés à partir de A ou de A′, sur l'axe comme sur le petit côté.
      const N = [1, 2, 3]
      const axe = (n: number, cote: number): Point => ({ x: C.x + cote * a * (1 - n / 4), y: C.y })
      const bord = (n: number, cote: number, s: number): Point => ({ x: C.x + cote * a, y: C.y - (s * b * n) / 4 })
      p.etape(
        'Les divisions',
        'Partagez CA, CA′ et chaque moitié des petits côtés en 4 parties égales. Numérotez-les à partir de A et de A′.',
        'Combien mesure une partie sur l’axe, et combien sur le petit côté ?',
        `Outil Segment avec une longueur imposée : ${a / 4} mm par partie sur l’axe, ${b / 4} mm par partie sur les petits côtés. Un petit trait marque chaque division.`,
      )
      const marque = (q: Point, direction: number) =>
        p.geste(segment(pol(q, 4, direction), pol(q, -4, direction)), [C], true)
      for (const cote of [-1, 1]) {
        for (const n of N) marque(axe(n, cote), 90)
        for (const s of [1, -1]) for (const n of N) marque(bord(n, cote, s), 0)
      }
      p.construire(...[-1, 1].flatMap((c) => N.flatMap((n) => [axe(n, c), bord(n, c, 1), bord(n, c, -1)])))
      const moitie = (s: number) => {
        const [pres, loin] = s > 0 ? [B, B2] : [B2, B]
        const points = [-1, 1].flatMap((cote) => N.map((n) => dd(pres, bord(n, cote, s), loin, axe(n, cote))))
        const [nomPres, nomLoin] = s > 0 ? ['B', 'B′'] : ['B′', 'B']
        p.etape(
          s > 0 ? 'La moitié du haut' : 'La moitié du bas',
          `Joignez ${nomPres} aux divisions des petits côtés situées ${s > 0 ? 'en haut' : 'en bas'}. Menez ensuite de ${nomLoin} une droite par chaque division de l’axe, jusqu’à la droite de même numéro.`,
          'Quelles droites se croisent sur l’ellipse ?',
          `La droite de ${nomPres} vers la division 1 du côté et celle de ${nomLoin} par la division 1 de l’axe se croisent sur l’ellipse. Même chose pour 2 et 3.`,
        )
        for (const cote of [-1, 1]) for (const n of N) p.ligne(pres, bord(n, cote, s))
        ;[-1, 1].forEach((cote, i) =>
          N.forEach((n, j) => p.geste(segment(loin, entre(loin, points[3 * i + j]!, 1.03)), [loin, axe(n, cote)])),
        )
        p.construire(...points)
        return points
      }
      const [haut, bas] = [moitie(1), moitie(-1)]
      p.etape(
        'L’ellipse',
        'Tracez l’ellipse par les douze points et par A, B, A′ et B′.',
        'En quels points l’ellipse touche-t-elle le rectangle ?',
        COURBE.replace('par un double-clic', 'en cliquant de nouveau le premier'),
      )
      p.tracer(
        courbe([
          A,
          ...haut.slice(0, 3),
          B,
          ...haut.slice(3).reverse(),
          A2,
          ...bas.slice(3),
          B2,
          ...bas.slice(0, 3).reverse(),
          A,
        ]),
      )
    },
  },
  {
    id: 'ellipse-foyers',
    nom: 'Ellipse par ses foyers',
    description: 'La somme des distances est constante.',
    enonce:
      'F et F′ sont les foyers, AA′ le grand axe. Construisez dix points de l’ellipse à l’aide des divisions 1, 2 et C du grand axe.',
    retenir:
      'Pour tout point de l’ellipse, la somme des distances aux deux foyers est égale au grand axe. C’est aussi le principe du tracé au fil, avec deux clous.',
    source: 'Encyclopædia Britannica, 1911, « Ellipse », propriété des foyers et construction 2',
    deduite: true,
    construire(h, p) {
      const C = p.point('C', { x: 210, y: 148 })
      const [a, c] = [h(140, 130, 145), h(100, 95, 105)]
      const [A, A2, F, F2] = [
        p.point('A', pol(C, a, 180)),
        p.point('A′', pol(C, a, 0)),
        p.point('F', pol(C, c, 180)),
        p.point('F′', pol(C, c, 0)),
      ]
      p.donner(segment(A, A2))
      const D = [p.point('1', pol(C, 0.9 * c, 180)), p.point('2', pol(C, 0.58 * c, 180)), C]
      for (const q of [F, F2, ...D]) p.donner(segment(pol(q, 3, 90), pol(q, 3, -90)))
      const points = (q: Point, s: number, u: Point, v: Point) =>
        cc(u, distance(A, q), v, distance(A2, q), pol(C, 200, s * 90))
      p.etape(
        'Les points donnés par C',
        'Reportez la distance AC depuis F et depuis F′, de chaque côté de l’axe.',
        'Quelle doit être la somme des distances d’un point aux deux foyers ?',
        'Prenez l’écartement AC et tracez un arc au-dessus et au-dessous de l’axe, depuis F puis depuis F′. Ils se croisent aux bouts du petit axe.',
      )
      const [B, B2] = [points(C, 1, F, F2), points(C, -1, F, F2)]
      p.prendre(A, C)
      p.coup(F, distance(A, C), [B, B2])
      p.coup(F2, distance(A, C), [B, B2])
      p.construire(B, B2)
      const rang = [D[1]!, D[0]!].map((q) => {
        const gauche = [1, -1].map((s) => points(q, s, F, F2)) as [Point, Point]
        const droite = [1, -1].map((s) => points(q, s, F2, F)) as [Point, Point]
        return { q, gauche, droite }
      })
      rang.forEach(({ q, gauche, droite }, i) => {
        const n = 2 - i
        p.etape(
          `Les quatre points de la division ${n}`,
          `Croisez les distances A${n} et A′${n} : l’une depuis un foyer, l’autre depuis l’autre foyer, puis en échangeant les foyers.`,
          `Que vaut A${n} + A′${n} ?`,
          `Prenez l’écartement A${n} : arcs depuis F et depuis F′. Prenez ensuite A′${n} : arcs depuis F′ et depuis F. Vous obtenez quatre points.`,
        )
        const [u, v] = [p.prendre(A, q), p.prendre(A2, q)]
        p.coup(F, u, gauche)
        p.coup(F2, u, droite)
        p.coup(F2, v, gauche)
        p.coup(F, v, droite)
        p.construire(...gauche, ...droite)
      })
      p.etape(
        'L’ellipse',
        'Tracez l’ellipse par les dix points et par A et A′.',
        'Dans quel ordre faut-il tourner ?',
        COURBE.replace('par un double-clic', 'en cliquant de nouveau le premier'),
      )
      const [d2, d1] = rang as [(typeof rang)[0], (typeof rang)[0]]
      p.tracer(
        courbe([
          A,
          d1.gauche[0],
          d2.gauche[0],
          B,
          d2.droite[0],
          d1.droite[0],
          A2,
          d1.droite[1],
          d2.droite[1],
          B2,
          d2.gauche[1],
          d1.gauche[1],
          A,
        ]),
      )
    },
  },
  {
    id: 'ellipse-arcs',
    nom: 'Ellipse approchée par quatre arcs',
    description: 'L’ovale tracé au compas, à partir des deux axes.',
    enonce:
      'Construisez l’ovale à quatre arcs qui remplace l’ellipse d’axes AA′ et BB′. D est donné : c’est le coin au-dessus de A.',
    retenir:
      'Ce n’est pas une vraie ellipse, mais quatre arcs qui se raccordent sans angle. Il est plus rapide à tracer, et les arcs se roulent plus facilement.',
    source: 'Encyclopædia Britannica, 1911, « Ellipse », construction 4',
    construire(h, p) {
      const C = { x: 180, y: 148 }
      const [a, b] = [h(95, 88, 98), h(68, 64, 70)]
      const { A, A2, B, B2 } = axes(p, C, a, b)
      const D = p.point('D', { x: A.x, y: B.y })
      p.donner(segment(A, D))
      p.donner(segment(D, B))
      const E = entre(A, D)
      const P = dd(E, B, D, B2)
      p.etape(
        'Un point de l’ellipse',
        'Construisez le milieu E de AD, puis le croisement P des droites EB et DB′.',
        'Quel point partage AD en deux ?',
        'Médiatrice de AD pour obtenir E. Tracez ensuite EB et DB′.',
      )
      p.mediatrice(A, D, 4)
      p.ligne(E, B)
      p.ligne(D, B2)
      p.construire(E, P)
      const G = entre(P, B)
      const O = dd(G, pol(G, 100, cap(P, B) + 90), B, B2)
      const R = distance(O, B)
      p.etape(
        'Le centre des grands arcs',
        'Construisez la médiatrice de PB : elle coupe la droite BB′ en O.',
        'Où est le centre d’un arc qui passe par P et par B ?',
        'Deux arcs égaux depuis P et B, puis la droite par leurs croisements, prolongée jusqu’à la droite BB′.',
      )
      p.ligne(B, B2, 0, Math.max(4, O.y - B2.y + 6))
      p.mediatrice(P, B, distance(O, G) - 0.46 * distance(P, B) + 10, 4)
      p.construire(O)
      const H = pol(O, R, 0)
      const J = secondCroisement(H, A2, O)
      const O1 = dd(J, O, A, A2)
      const O2 = { x: 2 * C.x - O1.x, y: C.y }
      const O3 = { x: O.x, y: 2 * C.y - O.y }
      const [K, L, N] = [
        { x: 2 * C.x - J.x, y: J.y },
        { x: J.x, y: 2 * C.y - J.y },
        { x: 2 * C.x - J.x, y: 2 * C.y - J.y },
      ]
      p.etape(
        'Le centre des petits arcs',
        'Tracez le cercle de centre O passant par B. Par O, menez la parallèle à AA′ jusqu’au cercle, du côté de A′ : c’est H. La droite HA′ recoupe le cercle en J, et JO coupe AA′ au centre cherché.',
        'Quelle droite contient les deux centres et le point de jonction de deux arcs tangents ?',
        'Cercle de centre O passant par B, puis trait d’équerre sur BB′ en O. Tracez HA′, puis JO : elle coupe AA′ en O₁, qui est aussi loin de J que de A′.',
      )
      p.cercle(O, B)
      p.geste(segment(O, pol(O, R + 6, 0)), [O])
      p.ligne(H, A2, 0, Math.max(0, distance(H, J) - distance(H, A2)) + 4)
      p.ligne(J, O)
      p.construire(J, O1)
      p.etape(
        'Les symétriques',
        'Construisez les deux autres centres, symétriques des premiers par rapport à C, puis les trois autres jonctions.',
        'Combien d’arcs et de centres l’ovale a-t-il ?',
        'Un arc de centre C passant par O₁ coupe AA′ au centre symétrique ; faites de même avec O. Joignez chaque grand centre à chaque petit centre, et prolongez jusqu’aux arcs.',
      )
      p.ligne(B2, B, 0, Math.max(4, B.y - O3.y + 6))
      p.coup(C, O1, [O2])
      p.coup(C, O, [O3])
      p.cercle(O3, B2)
      p.ligne(O, O2, 0, distance(O2, K) + 5)
      p.ligne(O3, O1, 0, distance(O1, L) + 5)
      p.ligne(O3, O2, 0, distance(O2, N) + 5)
      p.construire(O2, O3, K, L, N)
      p.etape('L’ovale', 'Tracez les quatre arcs.', 'Où chaque arc commence-t-il et finit-il ?', ARCS)
      p.tracer(arcPar(O, J, K, B), arcPar(O2, K, N, A), arcPar(O3, N, L, B2), arcPar(O1, L, J, A2))
    },
  },
  {
    id: 'ovale-longueur',
    nom: 'Ovale de longueur donnée',
    description: 'Quatre arcs à partir du grand axe.',
    enonce: 'Construisez l’ovale de grand axe AB, partagé en trois parties égales.',
    retenir:
      'Les centres de deux arcs voisins et leur point de jonction sont toujours alignés : c’est ce qui évite un angle.',
    source: 'Euclide, I.1 et III.11',
    deduite: true,
    construire(h, p) {
      const r = h(80, 65, 88)
      const [A, B] = [p.point('A', { x: 210 - 1.5 * r, y: 148 }), p.point('B', { x: 210 + 1.5 * r, y: 148 })]
      p.precision = `AB mesure ${3 * r} mm.`
      p.donner(segment(A, B))
      const [C, D] = [pol(A, r, 0), pol(B, r, 180)]
      p.etape(
        'Les petits centres',
        'Partagez AB en trois parties égales.',
        'Quelle longueur faut-il reporter ?',
        'Imposez le tiers de AB et reportez-le depuis A et depuis B, ou utilisez la division d’un segment vue en géométrie de base.',
      )
      p.coup(A, r, [C])
      p.coup(B, r, [D])
      p.construire(C, D)
      const [E, F] = [pol(C, r, 60), pol(C, r, -60)]
      p.etape(
        'Les grands centres',
        'Tracez les deux cercles de rayon un tiers de AB, centrés sur ces points. Leurs croisements sont les centres des grands arcs.',
        'Que peut-on dire du triangle formé par les deux petits centres et un croisement ?',
        'Cercle de centre le premier point passant par A, puis cercle de centre le second passant par B.',
      )
      p.cercle(C, A)
      p.cercle(D, B)
      p.construire(E, F)
      const T = [pol(C, r, 120), pol(D, r, 60), pol(D, r, -60), pol(C, r, -120)] as [Point, Point, Point, Point]
      p.etape(
        'Les points de jonction',
        'Joignez chaque grand centre aux deux petits centres et prolongez jusqu’aux cercles.',
        'Quelle droite contient les deux centres et la jonction ?',
        'Quatre droites : chacune part d’un croisement, passe par un petit centre et recoupe son cercle.',
      )
      p.ligne(F, C, 0, r + 6)
      p.ligne(F, D, 0, r + 6)
      p.ligne(E, D, 0, r + 6)
      p.ligne(E, C, 0, r + 6)
      p.construire(...T)
      p.etape('L’ovale', 'Tracez les quatre arcs.', 'Quel centre sert pour l’arc du haut ?', ARCS)
      p.tracer(
        arcPar(F, T[0], T[1], pol(F, r, 90)),
        arcPar(D, T[1], T[2], B),
        arcPar(E, T[2], T[3], pol(E, r, -90)),
        arcPar(C, T[3], T[0], A),
      )
    },
  },
  {
    id: 'ovale-largeur',
    nom: 'Ovale de largeur donnée',
    description: 'Quatre arcs à partir du petit axe.',
    enonce: 'Construisez l’ovale dont AB est le petit axe.',
    retenir: 'Ici, la largeur commande tout : la longueur de l’ovale en découle.',
    source: 'Euclide, III.11',
    deduite: true,
    construire(h, p) {
      const r = h(68, 55, 78)
      const C = { x: 210, y: 148 }
      const [A, B] = [p.point('A', pol(C, r, 90)), p.point('B', pol(C, r, -90))]
      p.donner(segment(A, B))
      const [D, E] = [pol(C, r, 180), pol(C, r, 0)]
      const T = [pol(B, 2 * r, 135), pol(B, 2 * r, 45), pol(A, 2 * r, -45), pol(A, 2 * r, -135)] as [
        Point,
        Point,
        Point,
        Point,
      ]
      p.etape(
        'Les petits centres',
        'Tracez le cercle de diamètre AB et son diamètre perpendiculaire à AB.',
        'De quel segment ce diamètre est-il la médiatrice ?',
        'Médiatrice de AB, prolongée des deux côtés, puis cercle de centre le milieu passant par A.',
      )
      p.mediatrice(A, B, 0.1 * r + 8)
      p.cercle(C, A)
      p.construire(D, E)
      p.etape(
        'Les points de jonction',
        'Depuis A et depuis B, tracez les grands arcs de rayon AB et les droites qui passent par les petits centres.',
        'Quelle droite contient deux centres et leur jonction ?',
        'Un arc de centre B passant par A, un arc de centre A passant par B. Joignez A et B aux deux petits centres, et prolongez jusqu’aux arcs.',
      )
      p.geste(arcPar(B, pol(B, 2 * r, 150), pol(B, 2 * r, 30), A), [B, A])
      p.geste(arcPar(A, pol(A, 2 * r, -30), pol(A, 2 * r, -150), B), [A, B])
      const plus = (2 - Math.SQRT2) * r + 6
      p.ligne(B, D, 0, plus)
      p.ligne(B, E, 0, plus)
      p.ligne(A, E, 0, plus)
      p.ligne(A, D, 0, plus)
      p.construire(...T)
      p.etape('L’ovale', 'Tracez les quatre arcs.', 'Quel point est le centre du grand arc du haut ?', ARCS)
      p.tracer(
        arcPar(B, T[0], T[1], A),
        arcPar(E, T[1], T[2], pol(E, r, 0)),
        arcPar(A, T[2], T[3], B),
        arcPar(D, T[3], T[0], pol(D, r, 180)),
      )
    },
  },
  {
    id: 'ove',
    nom: 'Ove',
    description: 'La forme d’un œuf, en quatre arcs.',
    enonce: 'Construisez l’ove de largeur AB, pointe en haut.',
    retenir:
      'L’ove combine un demi-cercle, deux grands arcs et un petit arc. Chaque jonction est sur la droite des centres.',
    source: 'Euclide, III.11',
    deduite: true,
    construire(h, p) {
      const r = h(75, 60, 85)
      const C = { x: 210, y: 170 }
      const [A, B] = [p.point('A', pol(C, r, 180)), p.point('B', pol(C, r, 0))]
      p.donner(segment(A, B))
      const D = pol(C, r, 90)
      const [T, U] = [pol(A, 2 * r, 45), pol(B, 2 * r, 135)]
      p.etape(
        'Le cercle et le petit centre',
        'Construisez le milieu de AB, le cercle de diamètre AB et son point le plus haut.',
        'Quelle droite est l’axe de symétrie de l’ove ?',
        'Médiatrice de AB, puis cercle de centre le milieu passant par A. Ils se coupent en haut au centre du petit arc.',
      )
      p.mediatrice(A, B, 4, 0.1 * r + 8)
      p.cercle(C, A)
      p.construire(D)
      p.etape(
        'Les points de jonction',
        'Tracez les grands arcs de centres A et B, de rayon AB, et les droites menées de A et de B par le petit centre.',
        'Où s’arrête chaque grand arc ?',
        'Arc de centre A passant par B, arc de centre B passant par A. Les droites A – petit centre et B – petit centre les coupent aux jonctions.',
      )
      p.geste(arc(A, 2 * r, -1, 1), [A, B])
      p.geste(arc(B, 2 * r, Math.PI, 1), [B, A])
      const plus = (2 - Math.SQRT2) * r + 6
      p.ligne(A, D, 0, plus)
      p.ligne(B, D, 0, plus)
      p.construire(T, U)
      p.etape('L’ove', 'Tracez les quatre arcs.', 'Quelle moitié du cercle fait partie de l’ove ?', ARCS)
      p.tracer(
        arcPar(C, A, B, pol(C, r, -90)),
        arcPar(A, B, T, pol(A, 2 * r, 20)),
        arcPar(D, T, U, pol(D, r, 90)),
        arcPar(B, U, A, pol(B, 2 * r, 160)),
      )
    },
  },
  {
    id: 'anse-panier',
    nom: 'Anse de panier',
    description: 'Un arc surbaissé à trois centres.',
    enonce: 'Construisez au-dessus de AB l’anse de panier à trois centres dont l’ouverture AB est partagée en trois.',
    retenir:
      'C’est la moitié de l’ovale de longueur donnée. On la trouve en maçonnerie, mais aussi sur des capots et des fonds de cuve.',
    source: 'Euclide, I.1 et III.11 ; la Britannica (1911, « Arch ») cite l’arc à trois centres sans donner le tracé',
    deduite: true,
    construire(h, p) {
      const r = h(85, 70, 95)
      const [A, B] = [p.point('A', { x: 210 - 1.5 * r, y: 160 }), p.point('B', { x: 210 + 1.5 * r, y: 160 })]
      p.precision = `AB mesure ${3 * r} mm.`
      p.donner(segment(A, B))
      const [C, D] = [pol(A, r, 0), pol(B, r, 180)]
      const F = pol(C, r, -60)
      const [T, U] = [pol(C, r, 120), pol(D, r, 60)]
      p.etape(
        'Les deux centres du bas',
        'Partagez AB en trois parties égales.',
        'Quelle longueur faut-il reporter ?',
        'Imposez le tiers de AB et reportez-le depuis A et depuis B.',
      )
      p.coup(A, r, [C])
      p.coup(B, r, [D])
      p.construire(C, D)
      p.etape(
        'Le centre du grand arc',
        'Construisez, sous AB, le troisième sommet du triangle équilatéral bâti sur ces deux centres.',
        'Quelle ouverture garder ?',
        'Avec un tiers de AB, tracez un arc depuis chaque centre, au-dessous de AB.',
      )
      p.coup(C, A, [F])
      p.coup(D, B, [F])
      p.construire(F)
      p.etape(
        'Les points de jonction',
        'Tracez les cercles des deux petits arcs et les droites menées du grand centre par les deux petits.',
        'Quelle droite contient deux centres et leur jonction ?',
        'Chaque droite, prolongée au-dessus de AB, coupe le petit cercle à la jonction.',
      )
      p.cercle(C, A)
      p.cercle(D, B)
      p.ligne(F, C, 0, r + 6)
      p.ligne(F, D, 0, r + 6)
      p.construire(T, U)
      p.etape('L’anse de panier', 'Tracez les trois arcs.', 'Dans quel ordre passe-t-on les trois centres ?', ARCS)
      p.tracer(arcPar(C, A, T, pol(C, r, 150)), arcPar(F, T, U, pol(F, r, 90)), arcPar(D, U, B, pol(D, r, 30)))
    },
  },
]

/** Second croisement de la droite ab avec le cercle, a étant déjà sur le cercle. */
function secondCroisement(a: Point, b: Point, c: Point): Point {
  const k = (2 * ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y))) / distance(a, b) ** 2
  return entre(a, b, k)
}

/** Arc brisé : deux arcs de même rayon, dont les centres sont sur la droite AB. */
function brise(h: Hasard, p: Plan, rapport: number, ou: string) {
  const l = 2 * h(70, 60, 78)
  const [A, B] = [p.point('A', { x: 210 - l / 2, y: 235 }), p.point('B', { x: 210 + l / 2, y: 235 })]
  const R = Math.round(l * rapport)
  p.precision = `AB mesure ${l} mm. Rayon des deux arcs : ${R} mm.`
  p.donner(segment({ x: 25, y: 235 }, { x: 395, y: 235 }))
  const [O, Q] = [pol(A, R, 0), pol(B, R, 180)]
  const S = cc(O, R, Q, R, { x: 210, y: 0 })
  p.etape(
    'Les deux centres',
    `Reportez le rayon sur la droite AB : depuis A vers la droite, puis depuis B vers la gauche. Les centres sont ${ou}.`,
    'Quel arc passe par A : celui dont le centre est à droite, ou à gauche ?',
    'Imposez le rayon, puis tracez un arc de centre A et un arc de centre B qui coupent la droite AB.',
  )
  p.coup(A, R, [O])
  p.coup(B, R, [Q])
  p.construire(O, Q)
  p.etape(
    'Le sommet',
    'Tracez les deux arcs, l’un par A, l’autre par B : ils se croisent au sommet.',
    'Quel rayon garde-t-on pour les deux arcs ?',
    'Arc de centre le point de droite, passant par A. Arc de centre le point de gauche, passant par B.',
  )
  const angle = (180 * Math.acos((R - l / 2) / R)) / Math.PI
  p.geste(arcPar(O, A, pol(O, R, 180 - angle - 6), S), [O, A])
  p.geste(arcPar(Q, B, pol(Q, R, angle + 6), S), [Q, B])
  p.construire(S)
  p.dejaTraces(arcPar(O, A, S, entre(A, S)), arcPar(Q, B, S, entre(B, S)))
}

export const ARCS_BRISES: Trace[] = [
  {
    id: 'ogive-equilaterale',
    nom: 'Ogive équilatérale',
    description: 'Deux arcs dont le rayon est l’ouverture.',
    enonce: 'Construisez au-dessus de AB l’arc brisé équilatéral.',
    retenir: 'A, B et le sommet forment un triangle équilatéral. Le rayon des deux arcs est égal à l’ouverture.',
    source: 'Encyclopædia Britannica, 1911, « Arch », forme 6 ; Euclide, I.1',
    construire(h, p) {
      const l = h(170, 140, 200)
      const [A, B] = [p.point('A', { x: 210 - l / 2, y: 245 }), p.point('B', { x: 210 + l / 2, y: 245 })]
      p.donner(segment(A, B))
      const S = pol(A, l, 60)
      p.etape(
        'Le sommet',
        'Construisez le point situé à la distance AB de A et de B.',
        'Quel triangle forment A, B et le sommet ?',
        'Arc de centre A passant par B, arc de centre B passant par A.',
      )
      p.coup(A, B, [S])
      p.coup(B, A, [S])
      p.construire(S)
      p.etape('L’ogive', 'Tracez les deux arcs.', 'L’arc qui part de B a-t-il son centre en A ou en B ?', ARCS)
      p.tracer(arcPar(A, B, S, entre(B, S)), arcPar(B, A, S, entre(A, S)))
    },
  },
  {
    id: 'ogive-lancette',
    nom: 'Ogive en lancette',
    description: 'Un arc brisé élancé.',
    enonce: 'Construisez au-dessus de AB l’arc brisé en lancette, au rayon demandé.',
    retenir: 'Plus le rayon dépasse l’ouverture, plus l’arc est pointu. Les centres sortent alors de l’ouverture.',
    source: 'Encyclopædia Britannica, 1911, « Arch », forme 8',
    construire: (h, p) => brise(h, p, 1.35, 'à l’extérieur de AB'),
  },
  {
    id: 'ogive-surbaissee',
    nom: 'Ogive surbaissée',
    description: 'Un arc brisé aplati.',
    enonce: 'Construisez au-dessus de AB l’arc brisé surbaissé, au rayon demandé.',
    retenir:
      'Quand le rayon est plus petit que l’ouverture, les centres sont entre A et B. S’il vaut la moitié de l’ouverture, on retrouve le demi-cercle.',
    source: 'Encyclopædia Britannica, 1911, « Arch », forme 7',
    construire: (h, p) => brise(h, p, 0.75, 'entre A et B'),
  },
  {
    id: 'arc-segmentaire',
    nom: 'Arc segmentaire',
    description: 'Une corde et une flèche.',
    enonce: 'Construisez au-dessus de AB l’arc de cercle de corde AB et de flèche f.',
    retenir: 'Avec la corde et la flèche, on retrouve le rayon d’une tôle déjà cintrée.',
    source: 'Encyclopædia Britannica, 1911, « Arch », forme 3 ; Euclide, IV.5 et III.25',
    deduite: true,
    construire(h, p) {
      const f = p.longueur('f', 40, 30, h(55, 48, 65))
      const l = h(200, 180, 215)
      const [A, B] = [p.point('A', { x: 210 - l / 2, y: 130 }), p.point('B', { x: 210 + l / 2, y: 130 })]
      p.donner(segment(A, B))
      const M = entre(A, B)
      const S = pol(M, f, 90)
      const R = (f * f + (l * l) / 4) / (2 * f)
      const O = pol(S, R, -90)
      p.etape(
        'Le sommet de l’arc',
        'Construisez la médiatrice de AB et reportez-y la flèche f, vers le haut.',
        'Où mesure-t-on la flèche d’un arc ?',
        'Médiatrice de AB, puis arc de centre le milieu et d’ouverture ff′.',
      )
      p.mediatrice(A, B, Math.max(4, distance(M, O) - 0.46 * l + 10), 4)
      p.coup(M, f, [S])
      p.construire(S)
      p.etape(
        'Le centre',
        'Construisez la médiatrice de la corde qui joint A au sommet : elle coupe la première au centre.',
        'Quelles cordes de l’arc connaissez-vous ?',
        'Deux arcs égaux depuis A et le sommet, puis la droite par leurs croisements, prolongée vers le bas.',
      )
      const c = distance(A, S)
      p.mediatrice(A, S, distance(entre(A, S), O) - 0.46 * c + 10, 4)
      p.construire(O)
      p.etape('L’arc', 'Tracez l’arc, de A à B.', 'Par quel point intermédiaire doit-il passer ?', ARCS)
      p.tracer(arcPar(O, A, B, S))
    },
  },
  {
    id: 'arc-surhausse',
    nom: 'Arc surhaussé',
    description: 'Un demi-cercle sur deux montants.',
    enonce: 'Construisez au-dessus de AB l’arc surhaussé : deux montants de hauteur k, puis un demi-cercle.',
    retenir: 'Le demi-cercle rejoint les montants sans angle, parce que son centre est à leur hauteur.',
    source: 'Encyclopædia Britannica, 1911, « Arch », formes 2 et 5',
    construire(h, p) {
      const k = p.longueur('k', 40, 30, h(70, 50, 85))
      const l = h(170, 140, 190)
      const [A, B] = [p.point('A', { x: 210 - l / 2, y: 260 }), p.point('B', { x: 210 + l / 2, y: 260 })]
      p.donner(segment(A, B))
      const [C, D] = [pol(A, k, 90), pol(B, k, 90)]
      const O = entre(C, D)
      p.etape(
        'Les montants',
        'Élevez une perpendiculaire à AB en A et en B, puis reportez-y la hauteur k.',
        'À quelle hauteur commence le demi-cercle ?',
        'Trait d’équerre en A et en B, puis un arc d’ouverture kk′ depuis chacun.',
      )
      p.perpendiculaire(A, A, B, k + 12)
      p.perpendiculaire(B, A, B, k + 12)
      p.coup(A, k, [C])
      p.coup(B, k, [D])
      p.construire(C, D)
      p.etape(
        'Le centre',
        'Joignez le haut des montants et construisez le milieu.',
        'Où est le centre d’un demi-cercle ?',
        'Segment entre les deux points, puis médiatrice.',
      )
      p.ligne(C, D)
      p.mediatrice(C, D, 4)
      p.construire(O)
      p.etape(
        'Le contour',
        'Tracez les deux montants et le demi-cercle.',
        'Le segment AB fait-il partie de l’arc ?',
        'A jusqu’au premier point, le demi-cercle, puis le second point jusqu’à B.',
      )
      p.tracer(segment(A, C), arcPar(O, C, D, pol(O, 1, 90)), segment(D, B))
    },
  },
  {
    id: 'accolade',
    nom: 'Arc en accolade',
    description: 'Deux doucines qui se rejoignent en pointe.',
    enonce: 'Construisez au-dessus de AB l’arc en accolade formé de quatre arcs égaux, de rayon la moitié de AB.',
    retenir: 'La courbe change de sens là où les deux centres et le point de jonction sont alignés.',
    source: 'Encyclopædia Britannica, 1911, « Arch », forme 11 ; Euclide, III.12',
    deduite: true,
    construire(h, p) {
      const r = h(85, 70, 95)
      const C = { x: 210, y: 230 }
      const [A, B] = [p.point('A', pol(C, r, 180)), p.point('B', pol(C, r, 0))]
      p.donner(segment(A, B))
      const [M, N] = [pol(C, r, 120), pol(C, r, 60)]
      const [K, L] = [pol(C, 2 * r, 120), pol(C, 2 * r, 60)]
      const S = entre(K, L)
      p.etape(
        'Les points de changement',
        'Construisez le milieu de AB et le demi-cercle de diamètre AB, puis reportez-y le rayon depuis A et depuis B.',
        'À quel angle correspond un report du rayon ?',
        'Médiatrice de AB, demi-cercle, puis deux arcs de même rayon : l’un de centre A, l’autre de centre B.',
      )
      p.mediatrice(A, B, 4)
      p.geste(demiCercle(C, r), [C, A])
      p.coup(A, C, [M])
      p.coup(B, C, [N])
      p.construire(C, M, N)
      p.etape(
        'Les centres du haut',
        'Prolongez les rayons qui passent par ces deux points et reportez-y encore le rayon.',
        'Où est le centre d’un arc qui prolonge un autre arc en sens contraire ?',
        'Droite du milieu de AB à chaque point, puis un arc de même rayon depuis ce point, vers l’extérieur.',
      )
      p.ligne(C, M, 0, r + 6)
      p.ligne(C, N, 0, r + 6)
      p.coup(M, C, [K])
      p.coup(N, C, [L])
      p.construire(K, L)
      p.etape(
        'La pointe',
        'Joignez les deux centres du haut et construisez la pointe, à la distance r de chacun.',
        'À quelle distance des centres se trouve la pointe ?',
        'Segment entre les deux centres. Un arc de même rayon depuis l’un d’eux le coupe à la pointe.',
      )
      p.ligne(K, L)
      p.coup(K, M, [S])
      p.construire(S)
      p.etape('L’accolade', 'Tracez les quatre arcs.', 'De quel centre part chaque arc ?', ARCS)
      p.tracer(
        arcPar(C, A, M, pol(C, r, 150)),
        arcPar(K, M, S, pol(K, r, -30)),
        arcPar(L, S, N, pol(L, r, -150)),
        arcPar(C, N, B, pol(C, r, 30)),
      )
    },
  },
]

export const COURBES: Trace[] = [
  {
    id: 'parabole',
    nom: 'Parabole',
    description: 'Foyer et directrice.',
    enonce:
      'F est le foyer, la droite verticale est la directrice. Construisez neuf points de la parabole à l’aide des divisions 1 à 4 de l’axe.',
    retenir:
      'Chaque point de la parabole est à la même distance du foyer et de la directrice. Un réflecteur parabolique suit cette courbe.',
    source: 'Encyclopædia Britannica, 1911, « Parabola » (excentricité égale à 1, sommet au milieu)',
    deduite: true,
    construire(h, p) {
      const y = 148
      const f = 2 * h(26, 24, 29)
      const D = p.point('D', { x: 70, y })
      const F = p.point('F', { x: 70 + f, y })
      p.donner(segment({ x: 70, y: 20 }, { x: 70, y: 276 }))
      const X = { x: 330, y }
      p.donner(segment(D, X))
      const M = [0.7, 1.35, 2.2, 3.2].map((k, i) => p.point(String(i + 1), { x: 70 + f * k, y }))
      for (const q of [F, ...M]) p.donner(segment(pol(q, 3, 90), pol(q, 3, -90)))
      const V = entre(D, F)
      p.etape(
        'Le sommet',
        'Construisez le sommet de la parabole, au milieu de DF.',
        'Quel point de l’axe est à égale distance du foyer et de la directrice ?',
        'Médiatrice de DF.',
      )
      p.mediatrice(D, F, 4)
      p.construire(V)
      const haut = M.map((m) => ({ x: m.x, y: y - Math.sqrt(distance(D, m) ** 2 - (m.x - F.x) ** 2) }))
      const bas = haut.map((q) => ({ x: q.x, y: 2 * y - q.y }))
      p.etape(
        'Les points de la courbe',
        'Pour chaque division, élevez la perpendiculaire à l’axe des deux côtés. Coupez-la par un arc de centre F, dont le rayon est la distance de D à cette division.',
        'À quelle distance de la directrice est toute la perpendiculaire menée par la division 1 ?',
        'Trait d’équerre à la division 1. Prenez l’écartement D1, puis tracez un arc de centre F qui coupe la perpendiculaire en haut et en bas. Recommencez avec 2, 3 et 4.',
      )
      M.forEach((m, i) => {
        const l = y - haut[i]!.y + 6
        p.perpendiculaire(m, D, X, l, l)
        p.coup(F, p.prendre(D, m), [haut[i]!, bas[i]!])
      })
      p.construire(...haut, ...bas)
      p.etape(
        'La parabole',
        'Tracez la parabole, d’un bout à l’autre, en passant par le sommet.',
        'Dans quel ordre parcourt-on les neuf points ?',
        COURBE,
      )
      p.tracer(courbe([...[...haut].reverse(), V, ...bas]))
    },
  },
  {
    id: 'hyperbole',
    nom: 'Hyperbole',
    description: 'La différence des distances est constante.',
    enonce:
      'F et F′ sont les foyers, A et A′ les sommets. Construisez la branche de droite à l’aide des divisions 1, 2 et 3.',
    retenir:
      'Pour tout point de la courbe, la différence des distances aux deux foyers est égale à AA′. Un cône coupé parallèlement à son axe donne une hyperbole.',
    source: 'Encyclopædia Britannica, 1911, « Hyperbola » (différence des distances aux foyers)',
    deduite: true,
    construire(h, p) {
      const C = { x: 170, y: 148 }
      const [a, c] = [h(45, 40, 50), h(75, 70, 80)]
      const [A, A2] = [p.point('A', pol(C, a, 180)), p.point('A′', pol(C, a, 0))]
      const [F, F2] = [p.point('F', pol(C, c, 180)), p.point('F′', pol(C, c, 0))]
      p.donner(segment({ x: 40, y: 148 }, { x: 400, y: 148 }))
      const M = [18, 48, 85].map((d, i) => p.point(String(i + 1), pol(F2, d, 0)))
      for (const q of [A, A2, F, F2, ...M]) p.donner(segment(pol(q, 3, 90), pol(q, 3, -90)))
      const de = (m: Point, s: number) => cc(F, distance(A, m), F2, distance(A2, m), { x: 400, y: 148 - s * 200 })
      const [haut, bas] = [M.map((m) => de(m, 1)), M.map((m) => de(m, -1))]
      p.etape(
        'Les points de la courbe',
        'Pour chaque division, croisez deux arcs : la distance de A à la division, reportée depuis F, et la distance de A′ à la division, reportée depuis F′.',
        'Que vaut la différence entre A1 et A′1 ?',
        'Prenez l’écartement A1 et tracez un arc de centre F, en haut et en bas. Prenez A′1 et tracez un arc de centre F′. Recommencez avec 2 et 3.',
      )
      M.forEach((m, i) => {
        p.coup(F, p.prendre(A, m), [haut[i]!, bas[i]!])
        p.coup(F2, p.prendre(A2, m), [haut[i]!, bas[i]!])
      })
      p.construire(...haut, ...bas)
      p.etape(
        'L’hyperbole',
        'Tracez la branche, d’un bout à l’autre, en passant par A′.',
        'Quel point de l’axe fait partie de la courbe ?',
        COURBE,
      )
      p.tracer(courbe([...[...haut].reverse(), A2, ...bas]))
    },
  },
  {
    id: 'spirale-archimede',
    nom: 'Spirale d’Archimède',
    description: 'S’éloigner du centre à pas constant.',
    enonce:
      'Tracez un tour de spirale : à chaque huitième de tour, la courbe s’éloigne de O de la même longueur. Partez de l’axe OX et tournez dans le sens inverse des aiguilles d’une montre.',
    retenir:
      'La distance au centre augmente en proportion de l’angle. Une tôle ou une bande enroulée en rouleau suit cette courbe.',
    source: 'Encyclopædia Britannica, 1911, « Spiral » (rayon proportionnel à l’angle)',
    deduite: true,
    construire(h, p) {
      const e = h(14, 11, 15)
      p.precision = `Avance par huitième de tour : ${e} mm.`
      const O = p.point('O', { x: 210, y: 148 })
      p.point('X', pol(O, 135, 0))
      for (let k = 0; k < 4; k++) p.donner(segment(pol(O, 135, 45 * k), pol(O, 135, 45 * k + 180)))
      const P = Array.from({ length: 8 }, (_, i) => pol(O, e * (i + 1), 45 * (i + 1)))
      p.etape(
        'Les huit points',
        'Marquez un point par demi-droite : 1 fois l’avance sur la première après OX, 2 fois sur la deuxième, et ainsi de suite jusqu’à 8 fois sur OX.',
        'À quelle distance de O est la courbe après un demi-tour ?',
        'Pour chaque demi-droite, imposez la longueur et tracez un petit arc de centre O. La longueur augmente de l’avance à chaque fois.',
      )
      P.forEach((q, i) => p.coup(O, e * (i + 1), [q]))
      p.construire(...P)
      p.etape('La spirale', 'Tracez la spirale, de O au huitième point.', 'D’où part la courbe ?', COURBE)
      p.tracer(courbe([O, ...P]))
    },
  },
]

export const PROPORTIONS: Trace[] = [
  {
    id: 'fraction-segment',
    nom: 'Fraction d’un segment',
    description: 'Prendre les trois cinquièmes d’une longueur.',
    enonce:
      'Placez sur AB le point P qui donne la fraction demandée de AB, à partir de A. Une demi-droite auxiliaire est donnée.',
    retenir: 'Une seule parallèle suffit : on n’a pas besoin de tracer toutes les divisions.',
    source: 'Euclide, VI.9',
    construire(h, p) {
      const n = h(5, 4, 6)
      const m = h(3, 2, 3)
      p.precision = `Fraction demandée : ${m}/${n} de AB.`
      const A = p.point('A', { x: 60, y: 220 })
      const B = p.point('B', { x: 60 + h(270, 220, 310), y: 220 })
      p.donner(segment(A, B))
      p.donner(segment(A, pol(A, 300, 35)))
      const r = Array.from({ length: n }, (_, i) => pol(A, 45 * (i + 1), 35))
      const P = entre(A, B, m / n)
      p.etape(
        'Le point P',
        `Reportez ${n} pas égaux sur la demi-droite, joignez le dernier à B, puis menez la parallèle par le repère ${m}.`,
        'Quel repère correspond à la fraction demandée ?',
        'Gardez une ouverture et reportez-la de proche en proche depuis A. Joignez le dernier repère à B. La parallèle se trace avec deux traits d’équerre.',
      )
      r.forEach((q, i) => p.coup(i ? r[i - 1]! : A, 45, [q], true))
      const fin = r.at(-1)!
      p.ligne(fin, B, 0, 4)
      const q = r[m - 1]!
      p.parallele(q, fin, B, 4, distance(q, P) + 6)
      p.construire(P)
      p.marquer([P], 90, 14)
    },
  },
  {
    id: 'division-proportionnelle',
    nom: 'Division proportionnelle',
    description: 'Agrandir une série de perçages.',
    enonce: 'AC est partagé par D et E. Partagez AB dans les mêmes proportions.',
    retenir: 'C’est la façon d’agrandir ou de réduire une répartition sans calcul, par exemple une ligne de trous.',
    source: 'Euclide, VI.10',
    construire(h, p) {
      const A = p.point('A', { x: 60, y: 230 })
      const B = p.point('B', { x: 60 + h(290, 250, 315), y: 230 })
      const [d, e, c] = [h(70, 50, 80), h(130, 110, 150), h(220, 190, 235)]
      const [D, E, C] = [p.point('D', pol(A, d, 40)), p.point('E', pol(A, e, 40)), p.point('C', pol(A, c, 40))]
      p.donner(segment(A, B))
      p.donner(segment(A, C))
      for (const q of [D, E]) p.donner(segment(pol(q, 3, 130), pol(q, 3, -50)))
      const [P, Q] = [entre(A, B, d / c), entre(A, B, e / c)]
      p.etape(
        'Les deux points de division',
        'Joignez C à B, puis menez les parallèles à CB par D et par E, jusqu’à AB.',
        'Quels bouts se correspondent sur les deux droites ?',
        'Segment CB. Pour chaque parallèle : un trait d’équerre sur CB, puis un second trait d’équerre sur ce trait, en passant par le point.',
      )
      p.ligne(C, B)
      p.parallele(D, C, B, 4, distance(D, P) + 6)
      p.parallele(E, C, B, 4, distance(E, Q) + 6)
      p.construire(P, Q)
      p.marquer([P, Q], 90, 14)
    },
  },
  {
    id: 'quatrieme-proportionnelle',
    nom: 'Quatrième proportionnelle',
    description: 'La règle de trois, au compas.',
    enonce:
      'Trouvez la longueur x telle que a est à b comme c est à x. Deux demi-droites d’origine D sont données : portez a puis b, bout à bout, sur celle du bas, et c sur celle du haut.',
    retenir: 'x = b × c ÷ a. C’est une règle de trois, faite sans calcul.',
    source: 'Euclide, VI.12',
    construire(h, p) {
      const a = p.longueur('a', 40, 25, h(110, 100, 125))
      const b = p.longueur('b', 40, 48, h(70, 60, 85))
      const c = p.longueur('c', 40, 71, h(130, 115, 145))
      const D = p.point('D', { x: 60, y: 260 })
      p.donner(segment(D, pol(D, 320, 0)))
      p.donner(segment(D, pol(D, 290, 35)))
      const [G, E, H, F] = [pol(D, a, 0), pol(D, a + b, 0), pol(D, c, 35), pol(D, c + (b * c) / a, 35)]
      p.etape(
        'Les trois longueurs',
        'Portez a puis b sur la demi-droite du bas, et c sur celle du haut.',
        'Quelles longueurs faut-il mettre bout à bout ?',
        'Prenez chaque écartement et reportez-le : a depuis D, b depuis le bout de a, c depuis D sur l’autre demi-droite.',
      )
      p.coup(D, a, [G])
      p.coup(G, b, [E])
      p.coup(D, c, [H])
      p.construire(G, E, H)
      p.etape(
        'La parallèle',
        'Joignez le bout de a au bout de c, puis menez la parallèle par le bout de b.',
        'Quelle droite relie les longueurs qui se correspondent ?',
        'Segment entre les bouts de a et de c. La parallèle se trace avec deux traits d’équerre. Elle coupe la demi-droite du haut : x va du bout de c à ce croisement.',
      )
      p.ligne(G, H)
      p.parallele(E, G, H, 4, distance(E, F) + 6)
      p.construire(F)
      // La demi-droite donnée porte déjà x : il suffit d'en construire le bout.
      p.resultat.push(segment(H, F, 'fort'))
    },
  },
  {
    id: 'moyenne-proportionnelle',
    nom: 'Moyenne proportionnelle',
    description: 'La racine carrée d’un produit, au compas.',
    enonce: 'Construisez en B la hauteur x telle que x × x = AB × BC.',
    retenir:
      'x = √(AB × BC). Cette construction donne le côté du carré qui a la même aire qu’un rectangle, ou le diamètre d’un disque de même aire qu’une ellipse.',
    source: 'Euclide, VI.13',
    construire(h, p) {
      const [a, b] = [h(180, 150, 190), h(80, 60, 100)]
      const A = p.point('A', { x: 65, y: 225 })
      const B = p.point('B', { x: 65 + a, y: 225 })
      const C = p.point('C', { x: 65 + a + b, y: 225 })
      p.donner(segment(A, C))
      p.donner(segment(pol(B, 3, 90), pol(B, 3, -90)))
      const M = entre(A, C)
      const D = pol(B, Math.sqrt(a * b), 90)
      p.etape(
        'Le demi-cercle',
        'Construisez le milieu de AC, puis le demi-cercle de diamètre AC, au-dessus.',
        'Quel angle voit-on sur AC depuis un point de ce demi-cercle ?',
        'Médiatrice de AC, puis arc de centre le milieu passant par A.',
      )
      p.mediatrice(A, C, 4)
      p.geste(demiCercle(M, distance(A, M)), [M, A])
      p.construire(M)
      p.etape(
        'La hauteur x',
        'Élevez la perpendiculaire en B jusqu’au demi-cercle : c’est x.',
        'Où s’arrête la hauteur ?',
        'Trait d’équerre en B, assez haut pour couper le demi-cercle. x va de B au croisement.',
      )
      p.perpendiculaire(B, A, C, distance(B, D) + 10)
      p.construire(D)
      p.tracer(segment(B, D))
    },
  },
  {
    id: 'section-or',
    nom: 'Section d’or',
    description: 'Le partage qui donne le pentagone.',
    enonce:
      'Placez sur AB le point H de la section d’or : AB est à AH comme AH est à HB. La plus grande partie est du côté de A.',
    retenir: 'AH mesure environ 0,618 fois AB. Ce rapport relie le côté et la diagonale du pentagone régulier.',
    source: 'Euclide, II.11 et VI.30',
    construire(h, p) {
      const l = h(180, 160, 200)
      const A = p.point('A', { x: 110, y: 160 })
      const B = p.point('B', { x: 110 + l, y: 160 })
      p.donner(segment(A, B))
      const E = pol(A, l / 2, -90)
      const F = pol(E, distance(E, B), 90)
      const H = pol(A, distance(A, F), 0)
      const M = entre(A, B)
      p.etape(
        'La moitié de AB, à angle droit',
        'Élevez en A la perpendiculaire à AB. Reportez la moitié de AB au-dessous de A : c’est le point E.',
        'De quel triangle rectangle part la construction ?',
        'Médiatrice de AB pour le milieu, trait d’équerre en A des deux côtés, puis arc de centre A passant par le milieu.',
      )
      p.mediatrice(A, B, 4)
      p.perpendiculaire(A, A, B, distance(A, F) + 10, l / 2 + 8)
      p.coup(A, M, [E])
      p.construire(E)
      p.etape(
        'Le point H',
        'Reportez EB sur la perpendiculaire, à partir de E, vers le haut : c’est F. Reportez ensuite AF sur AB, à partir de A.',
        'Quelle longueur reste-t-il quand on enlève la moitié de AB à EB ?',
        'Arc de centre E passant par B, jusqu’à la perpendiculaire. Puis arc de centre A passant par F, jusqu’à AB.',
      )
      p.coup(E, B, [F])
      p.coup(A, F, [H])
      p.construire(H)
      p.marquer([H], 90, 16)
    },
  },
]
