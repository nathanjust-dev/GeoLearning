import { arc, cercle, distance, distanceDroite, segment } from '../geometrie/traits'
import { PRECISION } from '../niveaux/mediatrice'
import { arcPar, entre, pol, symetriques } from './plan'
import type { Trace } from './registre'

const mm = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Étape 12 : divisions. Ces niveaux se font sans équerre ni mesure (décisions D13 et D14). */
export const DIVISIONS: Trace[] = [
  {
    id: 'division-segment',
    nom: 'Segment en parties égales',
    description: 'Diviser une longueur sans calcul.',
    enonce:
      'Partagez le segment AB en parties égales, à la règle et au compas, sans mesurer. Une demi-droite auxiliaire, qui part de A, est donnée.',
    retenir:
      'Des parallèles découpent deux droites dans les mêmes proportions. Des pas égaux sur la demi-droite donnent donc des parts égales sur AB, quel que soit le pas choisi.',
    source: 'Euclide, VI.9',
    construire(h, p) {
      const n = h(3, 3, 5)
      const A = p.point('A', { x: 60, y: 185 })
      const B = p.point('B', { x: 60 + h(230, 190, 300), y: 185 })
      p.precision = `Nombre de parties : ${n}.`
      p.donner(segment(A, B))
      p.donner(segment(A, pol(A, 290, 32)))
      const r = Array.from({ length: n }, (_, i) => pol(A, 40 * (i + 1), 32))
      const parts = Array.from({ length: n - 1 }, (_, i) => entre(A, B, (i + 1) / n))
      p.etape(
        'Des pas égaux sur la demi-droite',
        `À partir de A, reportez ${n} fois la même ouverture de compas sur la demi-droite.`,
        'Le pas doit-il être une valeur précise, ou seulement rester le même ?',
        `Choisissez une ouverture, gardez-la avec le cadenas, puis tracez un arc depuis A et depuis chaque nouveau repère, jusqu’au ${n}e.`,
      )
      r.forEach((q, i) => p.coup(i ? r[i - 1]! : A, 40, [q], true))
      p.condition(
        `Il faut ${n} repères sur la demi-droite, séparés par la même ouverture de compas, à partir de A.`,
        (points) => {
          const ds = points
            .filter((q) => distanceDroite(q, A, r[0]!) <= PRECISION && q.x > A.x + 1)
            .map((q) => distance(A, q))
          return ds.some((d) => r.every((_, i) => ds.some((e) => Math.abs(e - (i + 1) * d) <= PRECISION)))
        },
      )
      p.etape(
        'Les parallèles',
        `Joignez le dernier repère à B, puis menez les parallèles par les autres repères : elles coupent AB aux ${n - 1} points de division.`,
        'Quelle droite faut-il tracer d’abord pour que les autres lui soient parallèles ?',
        'Tracez le segment du dernier repère à B. Pour chaque autre repère, construisez la parallèle au compas : reportez la longueur de ce segment depuis le repère, et la distance entre les deux repères depuis B. Leur croisement donne la direction.',
      )
      const fin = r.at(-1)!
      p.ligne(fin, B, 0, 4)
      for (const q of r.slice(0, -1)) p.parallele(q, fin, B, 4, distance(fin, B) + 4)
      p.construire(...parts)
      p.marquer(parts, 90, 12)
    },
  },
  {
    id: 'division-cercle',
    nom: 'Cercle en 6 et 12',
    description: 'Préparer les divisions d’une virole.',
    enonce: 'Partagez le cercle de centre O en 12 parties égales, à partir du point A, à la règle et au compas.',
    retenir:
      'Le rayon se reporte exactement six fois sur le cercle. En partant aussi du diamètre perpendiculaire, on obtient les six points intermédiaires.',
    source: 'Coey, « Divide a Circle Into 12 Equal Parts » ; Euclide, IV.15',
    construire(h, p) {
      const O = p.point('O', { x: 210, y: 148 })
      const R = h(95, 70, 115)
      const t = h(90, 60, 120)
      const A = p.point('A', pol(O, R, t))
      p.donner(cercle(O, R))
      const P = (k: number) => pol(O, R, t + 30 * k)
      p.etape(
        'Le diamètre',
        'Tracez le diamètre qui part de A et marquez le point opposé sur le cercle.',
        'Par quel point passe tout diamètre ?',
        'Avec l’outil Droite, cliquez A puis O : elle recoupe le cercle au point opposé.',
      )
      p.ligne(A, O, 0, R + 8)
      p.construire(P(6))
      p.etape(
        'La division en 6',
        'Reportez le rayon du cercle de part et d’autre de A, puis de part et d’autre du point opposé.',
        'Combien de fois le rayon tient-il autour du cercle ?',
        'Gardez l’ouverture OA. Tracez un arc de centre A qui coupe le cercle deux fois, puis le même depuis le point opposé.',
      )
      p.coup(A, O, [P(2), P(10)])
      p.coup(P(6), O, [P(4), P(8)])
      p.construire(P(2), P(4), P(8), P(10))
      p.etape(
        'Le diamètre perpendiculaire',
        'Construisez le diamètre perpendiculaire au premier.',
        'De quel segment ce diamètre est-il la médiatrice ?',
        'Construisez la médiatrice du premier diamètre : deux arcs de même ouverture depuis ses extrémités. Prolongez-la jusqu’au cercle.',
      )
      p.mediatrice(A, P(6), 18)
      p.construire(P(3), P(9))
      p.etape(
        'La division en 12',
        'Reportez de nouveau le rayon, depuis les deux extrémités de ce second diamètre.',
        'Quels arcs vous ont donné la division en 6 ? D’où repartir ?',
        'Avec l’ouverture OA, tracez un arc de part et d’autre de chacune des deux nouvelles extrémités.',
      )
      const rayon = p.prendre(O, A)
      p.coup(P(3), rayon, [P(1), P(5)])
      p.coup(P(9), rayon, [P(7), P(11)])
      p.construire(...Array.from({ length: 11 }, (_, i) => P(i + 1)))
      for (let k = 0; k < 12; k++) p.marquer([P(k)], t + 30 * k, 12)
    },
  },
  {
    id: 'report-cordes',
    nom: 'Report de cordes',
    description: 'Comprendre pourquoi on calcule π × D.',
    enonce:
      'Ce cercle est déjà partagé en 12. Déroulez-le sur la droite à partir de A, en reportant 12 fois la corde CD au compas.',
    retenir:
      'La corde coupe au plus court : elle est plus petite que l’arc. L’erreur se répète 12 fois. C’est pourquoi on calcule π × D pour une pièce précise.',
    source: 'Longfield, Sheet Metal Drafting (report des divisions, comparé au calcul)',
    construire(h, p) {
      const O = p.point('O', { x: 110, y: 85 })
      const R = h(48, 38, 52)
      p.donner(cercle(O, R))
      for (let k = 0; k < 12; k++) p.donner(segment(pol(O, R - 4, 30 * k), pol(O, R + 4, 30 * k)))
      const C = p.point('C', pol(O, R, 0))
      const D = p.point('D', pol(O, R, 30))
      const A = p.point('A', { x: 30, y: 215 })
      p.donner(segment(A, { x: 400, y: 215 }))
      const c = distance(C, D)
      const Q = Array.from({ length: 12 }, (_, i) => ({ x: A.x + c * (i + 1), y: 215 }))
      p.etape(
        'Le premier report',
        'Prenez l’écartement CD et reportez-le sur la droite, à partir de A.',
        'Quel outil garde un écartement sans le mesurer ?',
        'Outil Écartement : cliquez C puis D. Verrouillez le cadenas, puis tracez un arc de centre A qui coupe la droite.',
      )
      p.prendre(C, D)
      p.coup(A, c, [Q[0]!])
      p.construire(Q[0]!)
      p.etape(
        'Les douze reports',
        'Continuez de proche en proche, jusqu’au douzième repère.',
        'Où placer le centre de chaque nouvel arc ?',
        'Gardez la même ouverture. Chaque nouveau croisement devient le centre de l’arc suivant.',
      )
      for (let i = 1; i < 12; i++) p.coup(Q[i - 1]!, c, [Q[i]!])
      p.construire(...Q)
      p.marquer([A, ...Q], 90, 10)
      const [corde, vrai] = [12 * c, 2 * Math.PI * R]
      p.remarque = `Ici, les 12 cordes donnent ${mm(corde)} mm, alors que le cercle de diamètre ${2 * R} mm mesure ${mm(vrai)} mm. Il manque ${mm(vrai - corde)} mm.`
    },
  },
]

/** Cercles et raccordements, toujours sans équerre ni mesure. */
export const CERCLES_BASE: Trace[] = [
  {
    id: 'tangente',
    nom: 'Tangente',
    description: 'Mener une tangente à un cercle.',
    enonce: 'Tracez la tangente au cercle de centre O, au point T, à la règle et au compas.',
    retenir:
      'La tangente est perpendiculaire au rayon qui arrive au point de contact. Elle touche le cercle sans le couper.',
    source: 'Euclide, III.18 et I.11',
    construire(h, p) {
      const O = p.point('O', { x: 190, y: 165 })
      const R = h(75, 60, 85)
      const t = h(40, 15, 75)
      const T = p.point('T', pol(O, R, t))
      p.donner(cercle(O, R))
      const [m, n] = [pol(T, 35, t), pol(T, -35, t)]
      const [x, y] = [pol(T, 40, t + 90), pol(T, -40, t + 90)]
      p.etape(
        'Deux repères sur le rayon',
        'Prolongez le rayon OT, puis marquez deux points de cette droite à égale distance de T.',
        'Quel angle la tangente fait-elle avec le rayon OT ?',
        'Tracez la droite OT. Un cercle de centre T la coupe en deux points, un de chaque côté.',
      )
      p.ligne(O, T, 0, 55)
      p.coup(T, 35, [m, n], true)
      p.condition(
        'Il faut deux repères sur la droite OT, à la même distance de T, un de chaque côté.',
        symetriques(T, O, T),
      )
      p.etape(
        'Un point de la tangente',
        'Construisez un point situé à égale distance des deux repères.',
        'T est le milieu des deux repères. Quelle construction connaissez-vous déjà ?',
        'Tracez deux arcs de même ouverture, plus grande que la distance de T à un repère, depuis chaque repère.',
      )
      p.coup(m, x, [x, y], true)
      p.coup(n, x, [x, y], true)
      p.construireSur(T, x)
      p.etape(
        'La tangente',
        'Tracez la tangente en trait fort. Elle passe par T et dépasse des deux côtés.',
        'Par quels points construits doit-elle passer ?',
        'Choisissez le trait fort et l’outil Droite, puis cliquez T et votre croisement.',
      )
      p.tracerDroite(pol(T, 90, t + 90), pol(T, -90, t + 90), [T, x], [pol(T, 20, t + 90), pol(T, -20, t + 90)])
    },
  },
  {
    id: 'centre-arc',
    nom: 'Centre d’un arc',
    description: 'Retrouver un centre perdu.',
    enonce: 'Le centre de cet arc est perdu. Retrouvez-le à l’aide des points A, B et C, puis complétez le cercle.',
    retenir:
      'Le centre est à égale distance de tous les points du cercle : il est donc sur la médiatrice de chaque corde. Deux médiatrices suffisent.',
    source: 'Coey, « Draw an Arc Through Three Points » ; Euclide, III.1 et III.25',
    construire(h, p) {
      const O = { x: 210, y: 165 }
      const R = h(105, 85, 115)
      const s = h(0, -8, 8)
      const [A, B, C] = [
        p.point('A', pol(O, R, 165 + s)),
        p.point('B', pol(O, R, 95 + s)),
        p.point('C', pol(O, R, 25 + s)),
      ]
      p.donner(arc(O, R, (-(175 + s) * Math.PI) / 180, (160 * Math.PI) / 180))
      const corde = (a: typeof A, b: typeof A) => {
        const l = distance(a, b)
        p.mediatrice(a, b, Math.max(6, Math.sqrt(R * R - (l * l) / 4) - 0.46 * l + 14), 4)
      }
      p.etape(
        'Une première médiatrice',
        'Construisez la médiatrice de A et B.',
        'Où se trouvent tous les points situés à égale distance de A et de B ?',
        'Tracez deux arcs de même ouverture depuis A et B, puis la droite par leurs deux croisements.',
      )
      corde(A, B)
      p.construireSur(O, entre(A, B), O)
      p.etape(
        'Le centre',
        'Construisez la médiatrice de B et C : elle coupe la première au centre.',
        'Le centre est sur une première droite. Laquelle peut la couper en ce point ?',
        'Recommencez avec B et C. Prolongez les deux médiatrices jusqu’à ce qu’elles se croisent.',
      )
      corde(B, C)
      p.construire(O)
      p.etape(
        'Le cercle complet',
        'Tracez le cercle entier en trait fort.',
        'Quel point du cercle connaissez-vous déjà ?',
        'Trait fort, outil Cercle : cliquez le centre trouvé, puis A.',
      )
      p.tracer(cercle(O, R))
    },
  },
  {
    id: 'raccordement',
    nom: 'Raccordement d’équerre',
    description: 'Relier deux droites perpendiculaires par un arc.',
    enonce: 'Arrondissez l’angle droit de sommet S par un arc de rayon R. Le rayon est donné par le segment RR′.',
    retenir:
      'Au point de contact, le rayon est perpendiculaire à la droite. Ici, le sommet, les deux contacts et le centre forment un carré de côté R.',
    source: 'Euclide, III.18 et I.46',
    deduite: true,
    construire(h, p) {
      const S = p.point('S', { x: 110, y: 235 })
      const R = p.longueur('R', 250, 60, h(65, 45, 85))
      p.donner(segment(S, pol(S, 190, 90)))
      p.donner(segment(S, pol(S, 250, 0)))
      const [T, U, C] = [pol(S, R, 90), pol(S, R, 0), { x: S.x + R, y: S.y - R }]
      p.etape(
        'Les points de contact',
        'Reportez le rayon R sur chaque côté, à partir de S.',
        'À quelle distance du sommet l’arc touche-t-il chaque côté, quand l’angle est droit ?',
        'Prenez l’écartement RR′ et gardez-le. Un arc de centre S coupe les deux côtés aux points de contact.',
      )
      p.coup(S, R, [T, U])
      p.construire(T, U)
      p.etape(
        'Le centre',
        'Construisez le centre de l’arc, à la distance R des deux points de contact.',
        'Quelle figure forment S, les deux contacts et le centre ?',
        'Avec la même ouverture, tracez un arc depuis chaque point de contact. Leur croisement, à l’intérieur de l’angle, est le centre.',
      )
      p.coup(T, R, [C])
      p.coup(U, R, [C])
      p.construire(C)
      p.etape(
        'L’arc de raccordement',
        'Tracez l’arc en trait fort, d’un point de contact à l’autre.',
        'Où l’arc commence-t-il et où finit-il exactement ?',
        'Trait fort, outil Arc : cliquez le centre, puis un point de contact, puis l’autre.',
      )
      p.tracer(arcPar(C, T, U, S))
    },
  },
]
