import { ecrireNombre, lireNombre } from '../calcul/calcul'
import { erreursLongueur, longueurDeveloppee, type Virole } from '../calcul/virole'
import type { Donnees, Repere } from '../dessin/Feuille'
import { intersections, toutesIntersections } from '../geometrie/intersections'
import {
  TOUR,
  cercle,
  confondus,
  distance,
  distanceDroite,
  normaliserAngle,
  segment,
  type Arc,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'
import { PRECISION } from './mediatrice'
import type { Etape, Resultat } from './types'

/** Tolérance (mm) sur les cotes du développé, écrite dans l'énoncé (décision D21). */
export const TOLERANCE = 1

const JUSTE: Resultat = { juste: true }
const faux = (message: string, reperes: Repere[] = []): Resultat => ({ juste: false, message, reperes })
const surPoints = (points: Point[]): Repere[] => points.map((point) => ({ type: 'point', point }))
const surTraits = (traits: Trait[]): Repere[] => traits.map((trait) => ({ type: 'trait', trait }))
const estSegment = (t: Trait): t is Segment => t.type === 'segment'
const estArc = (t: Trait): t is Arc => t.type === 'arc'

// --- Énoncé ---------------------------------------------------------------------------

/** Cotes fixes au premier essai, puis nouvelles (décision D25). Plages à confirmer par le métier. */
export function viroleDeDepart(essai: number, hasard: () => number = Math.random): Virole {
  if (essai === 0) return { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }
  const tirer = (min: number, max: number, pas: number) =>
    min + pas * Math.floor(hasard() * (Math.floor((max - min) / pas) + 1))
  return {
    diametreExterieur: tirer(120, 250, 5),
    epaisseur: tirer(2, 6, 1),
    hauteur: tirer(80, 200, 5),
  }
}

/**
 * Vues cotées à l'échelle et point de départ A. La vue de dessus est placée sous la vue de
 * face, comme dans la disposition européenne des vues.
 */
export function feuilleVirole(v: Virole): { donnees: Donnees; a: Point } {
  const { diametreExterieur: d, epaisseur: e, hauteur: h } = v
  const [x, y] = [70, 60]
  const cx = x + d / 2
  const bas = y + h
  const cy = bas + 60 + d / 2
  const hauteur = cy + d / 2 + 35
  const a = { x: x + d + 110, y: hauteur / 2 + h / 2 }
  const coins = [
    { x, y },
    { x: x + d, y },
    { x: x + d, y: bas },
    { x, y: bas },
  ]
  const vertical = (vx: number, y1: number, y2: number) => segment({ x: vx, y: y1 }, { x: vx, y: y2 })
  const centre = { x: cx, y: cy }
  return {
    a,
    donnees: {
      largeur: a.x + longueurDeveloppee(v) + 45,
      hauteur,
      points: [{ nom: 'A', position: a }],
      traits: [
        ...coins.map((c, i) => segment(c, coins[(i + 1) % 4]!)),
        cercle(centre, d / 2),
        cercle(centre, d / 2 - e),
      ],
      lignes: [
        { style: 'cache', trait: vertical(x + e, y, bas) },
        { style: 'cache', trait: vertical(x + d - e, y, bas) },
        { style: 'axe', trait: vertical(cx, y - 8, bas + 8) },
        { style: 'axe', trait: vertical(cx, cy - d / 2 - 8, cy + d / 2 + 8) },
        { style: 'axe', trait: segment({ x: x - 8, y: cy }, { x: x + d + 8, y: cy }) },
      ],
      cotes: [
        { a: { x, y }, b: { x: x + d, y }, decalage: -28, texte: `Ø ${d}` },
        { a: { x, y: bas }, b: { x, y }, decalage: -28, texte: `${h}` },
        { a: { x: x + d - e, y: bas }, b: { x: x + d, y: bas }, decalage: 24, texte: `ép. ${e}` },
      ],
    },
  }
}

// --- Reconnaissance du tracé ----------------------------------------------------------

/** Longueur développée reportée depuis A : le point B est un vrai croisement. */
interface Base {
  a: Point
  b: Point
}

interface Montants extends Base {
  /** Sens dans lequel la virole est tracée, de part ou d'autre de AB. */
  n: Point
  depuisA: Segment[]
  depuisB: Segment[]
}

export interface Rectangle extends Base {
  c: Point
  d: Point
}

const plus = (p: Point, u: Point, k: number): Point => ({ x: p.x + k * u.x, y: p.y + k * u.y })
const produit = (p: Point, q: Point, u: Point) => (q.x - p.x) * u.x + (q.y - p.y) * u.y
const direction = (p: Point, q: Point): Point => plus({ x: 0, y: 0 }, { x: q.x - p.x, y: q.y - p.y }, 1 / distance(p, q))
const passePar = (s: Segment, p: Point) => distanceDroite(p, s.a, s.b) <= PRECISION
/** Vrai si le trait droit atteint le point, à la tolérance près. */
const atteint = (s: Segment, p: Point) => {
  const u = direction(s.a, s.b)
  const k = produit(s.a, p, u)
  return k >= -TOLERANCE && k <= distance(s.a, s.b) + TOLERANCE
}
const proche = (x: number, y: number) => Math.abs(x - y) <= TOLERANCE

function trouverBases(traits: readonly Trait[], a: Point, longueur: number): Base[] {
  const droites = traits.filter((t): t is Segment => estSegment(t) && passePar(t, a) && atteint(t, a))
  if (droites.length === 0) return []
  return toutesIntersections(traits)
    .filter((p) => proche(distance(a, p), longueur) && droites.some((s) => passePar(s, p) && atteint(s, p)))
    .map((b) => ({ a, b }))
}

/**
 * Perpendiculaires issues de `pied`, du côté `n`, encore dans la tolérance à la hauteur voulue.
 * Elles montent au moins à mi-hauteur : le petit trait qui marque B n'en est pas une.
 */
function perpendiculaires(traits: readonly Trait[], pied: Point, n: Point, hauteur: number): Segment[] {
  return traits.filter(
    (s): s is Segment =>
      estSegment(s) &&
      passePar(s, pied) &&
      atteint(s, pied) &&
      distanceDroite(plus(pied, n, hauteur), s.a, s.b) <= TOLERANCE &&
      Math.max(produit(pied, s.a, n), produit(pied, s.b, n)) >= hauteur / 2,
  )
}

function deuxCotes({ a, b }: Base): Point[] {
  const u = direction(a, b)
  return [
    { x: u.y, y: -u.x },
    { x: -u.y, y: u.x },
  ]
}

function trouverMontants(traits: readonly Trait[], bases: Base[], hauteur: number): Montants[] {
  return bases.flatMap((base) =>
    deuxCotes(base)
      .map((n) => ({
        ...base,
        n,
        depuisA: perpendiculaires(traits, base.a, n, hauteur),
        depuisB: perpendiculaires(traits, base.b, n, hauteur),
      }))
      .filter((m) => m.depuisA.length > 0 && m.depuisB.length > 0),
  )
}

/** Croisements marqués sur une perpendiculaire par un autre trait que ceux de `sauf`. */
function marques(traits: readonly Trait[], montants: Segment[], sauf: readonly Trait[] = []): Point[] {
  const points: Point[] = []
  for (const m of montants) {
    for (const t of traits) {
      if (sauf.includes(t)) continue
      for (const p of intersections(m, t)) if (!points.some((q) => confondus(p, q))) points.push(p)
    }
  }
  return points
}

function trouverRectangles(traits: readonly Trait[], montants: Montants[], hauteur: number): Rectangle[] {
  const trouves: Rectangle[] = []
  for (const m of montants) {
    const sommets = (pied: Point, cotes: Segment[], s: Segment) =>
      cotes
        .flatMap((c) => intersections(c, s))
        .filter((p) => produit(pied, p, m.n) > 0 && proche(distance(pied, p), hauteur))
    for (const s of traits.filter(estSegment)) {
      const d = sommets(m.a, m.depuisA, s)[0]
      const c = sommets(m.b, m.depuisB, s)[0]
      if (!c || !d) continue
      // Le côté du haut, fin et fort, ne prouve pas lui-même que la hauteur a été reportée.
      const cotesDuHaut = traits.filter((t) => estSegment(t) && passePar(t, c) && passePar(t, d))
      const marque = (p: Point, cotes: Segment[]) =>
        marques(traits, cotes, cotesDuHaut).some((q) => distance(p, q) <= PRECISION)
      const [cMarque, dMarque] = [marque(c, m.depuisB), marque(d, m.depuisA)]
      const parallele = Math.abs(produit(m.a, d, m.n) - produit(m.b, c, m.n)) <= PRECISION
      if ((cMarque && dMarque) || (parallele && (cMarque || dMarque))) trouves.push({ a: m.a, b: m.b, c, d })
    }
  }
  return trouves
}

export interface Trace {
  bases: Base[]
  montants: Montants[]
  rectangles: Rectangle[]
}

/** Ce que l'on reconnaît dans le dessin, quel que soit l'ordre des traits (décision D22). */
export function analyser(traits: readonly Trait[], v: Virole, a: Point): Trace {
  const bases = trouverBases(traits, a, longueurDeveloppee(v))
  const montants = trouverMontants(traits, bases, v.hauteur)
  return { bases, montants, rectangles: trouverRectangles(traits, montants, v.hauteur) }
}

// --- Étapes ---------------------------------------------------------------------------

/** Longueurs des deux diagonales lues à la règle, telles que l'élève les a écrites. */
export interface Mesures {
  ac: string
  bd: string
}

export function etapesVirole(v: Virole, a: Point, mesures: Mesures): Etape[] {
  return [
    {
      titre: 'Reporter la longueur',
      consigne: 'Depuis A, tracez une droite. Marquez-y le point B, à la longueur développée.',
      verifier: (traits) => verifierLongueur(traits, v, a),
      question: 'Quel outil peut recevoir la longueur écrite dans la case, sans la lire à l’œil ?',
      methode:
        'Écrivez la longueur dans la case, puis cliquez « Repère sur la règle ». Posez la règle en partant de A, tracez jusqu’au repère, puis cliquez dessus pour le marquer d’un petit trait. Au compas : « Régler le compas », pointe en A, un petit arc qui coupe la droite.',
    },
    {
      titre: 'Élever les perpendiculaires',
      consigne: 'Tracez une perpendiculaire à AB en A et une autre en B, du même côté.',
      verifier: (traits) => verifierPerpendiculaires(traits, v, a),
      question: 'Quel instrument donne un angle droit quand on l’appuie sur une droite ?',
      methode:
        'Prenez l’équerre. Cliquez A puis B : elle s’appuie sur cette droite. Cliquez A pour la placer, puis longez-la en maintenant le clic. Faites de même en B, plus haut que la hauteur de la virole.',
    },
    {
      titre: 'Reporter la hauteur et fermer',
      consigne: 'Reportez la hauteur sur les deux perpendiculaires, puis tracez le quatrième côté.',
      verifier: (traits) => verifierFermeture(traits, v, a),
      question: 'Sur quelle vue la hauteur est-elle en vraie grandeur, et avec quoi peut-on la reporter ?',
      methode:
        'Réglez le compas sur la hauteur, avec la case ou en la prenant sur la vue de face. Pointe en A, tracez un petit arc sur la perpendiculaire. Recommencez en B sans changer l’ouverture. Joignez les deux croisements à la règle.',
    },
    {
      titre: 'Contrôler les diagonales',
      consigne: 'Comparez les deux diagonales, AC et BD, au compas ou à la règle graduée.',
      verifier: (traits) => verifierDiagonales(traits, v, a, mesures),
      question: 'Si le tracé penche un peu, les deux diagonales restent-elles égales ?',
      methode:
        'Au compas : pointe en A, ouverture jusqu’à C, tracez un petit arc en C. Sans changer l’ouverture, pointe en B : l’arc doit passer par D. À la règle : zéro en A, lisez en C ; puis zéro en B, lisez en D. Zoomez pour voir les millimètres.',
    },
    {
      titre: 'Repasser le contour',
      consigne: 'Repassez les quatre côtés du développé en trait fort, d’un coin à l’autre.',
      verifier: (traits) => verifierContour(traits, v, a),
      question: 'Comment distinguer, sur la tôle, la ligne à couper des traits de construction ?',
      methode:
        'Choisissez « Trait fort ». Pour chaque côté, posez la règle contre les deux coins et tracez de l’un à l’autre. Le crayon s’arrête sur les coins.',
    },
  ]
}

function verifierLongueur(traits: readonly Trait[], v: Virole, a: Point): Resultat {
  const longueur = longueurDeveloppee(v)
  if (analyser(traits, v, a).bases.length > 0) return JUSTE

  const segments = traits.filter(estSegment)
  if (segments.length === 0) {
    return faux('Aucune droite n’est encore tracée à la règle. Partez de A, le point donné sur la feuille.')
  }
  const depuisA = segments.filter((s) => passePar(s, a) && atteint(s, a))
  if (depuisA.length === 0) {
    const presque = segments.filter((s) => distanceDroite(a, s.a, s.b) <= 5 && atteint(s, a))
    return presque.length > 0
      ? faux(
          'Votre droite passe tout près de A, mais pas dessus. Attendez le cercle orange avant de cliquer.',
          [...surTraits(presque), ...surPoints([a])],
        )
      : faux('Aucune de vos droites ne part de A.', surPoints([a]))
  }

  const droite = depuisA.reduce((s, t) => (distance(t.a, t.b) > distance(s.a, s.b) ? t : s))
  const croisements = toutesIntersections(traits)
    .filter((p) => distance(p, a) > TOLERANCE && passePar(droite, p) && atteint(droite, p))
    .sort((p, q) => Math.abs(distance(a, p) - longueur) - Math.abs(distance(a, q) - longueur))
  const point = croisements[0]
  if (point) {
    const d = distance(a, point)
    const connue = erreursLongueur(v).find((e) => proche(d, e.valeur))
    if (connue) return faux(`Ce point est à ${ecrireNombre(d, 1)} mm de A. ${connue.message}`, surPoints([point]))
    if (proche(d, v.hauteur)) {
      return faux('Ce point est à la hauteur de la virole. Il faut d’abord reporter sa longueur développée.', surPoints([point]))
    }
    return faux(
      `Ce point est trop ${d < longueur ? 'près' : 'loin'} de A : je mesure ${ecrireNombre(d, 1)} mm. Comparez avec votre calcul.`,
      surPoints([point]),
    )
  }
  const bouts = [droite.a, droite.b]
  const etendue = Math.max(...bouts.map((p) => distance(a, p)))
  if (etendue < longueur - TOLERANCE) {
    return faux(
      'Votre droite part bien de A, mais elle est plus courte que la longueur développée. Prolongez-la.',
      surTraits([droite]),
    )
  }
  return faux(
    'Votre droite est assez longue, mais aucun point n’y est marqué. Le bout d’un trait ne compte pas : croisez la droite par un petit trait ou un arc.',
    surTraits([droite]),
  )
}

function verifierPerpendiculaires(traits: readonly Trait[], v: Virole, a: Point): Resultat {
  const { bases, montants } = analyser(traits, v, a)
  if (montants.length > 0) return JUSTE
  const base = bases[0]!
  const [n1, n2] = deuxCotes(base) as [Point, Point]
  const de = (p: Point) => [n1, n2].map((n) => perpendiculaires(traits, p, n, v.hauteur).length > 0)
  const [enA, enB] = [de(base.a), de(base.b)]
  const fait = (cotes: boolean[]) => cotes.some(Boolean)

  if (fait(enA) && fait(enB)) {
    return faux('Vos deux perpendiculaires sont justes, mais elles partent chacune d’un côté différent de AB.', surPoints([base.a, base.b]))
  }
  for (const [pied, nom, cotes] of [[base.a, 'A', enA], [base.b, 'B', enB]] as const) {
    if (fait(cotes)) continue
    const autres = traits.filter(
      (s): s is Segment => estSegment(s) && !(passePar(s, base.a) && passePar(s, base.b)),
    )
    const issus = autres.filter((s) => passePar(s, pied) && atteint(s, pied) && distance(s.a, s.b) >= 20)
    const droit = (s: Segment) =>
      [n1, n2].some((n) => distanceDroite(plus(pied, n, v.hauteur), s.a, s.b) <= TOLERANCE)
    const courts = issus.filter(droit)
    const penches = issus.filter((s) => !droit(s))
    if (penches.length > 0) {
      return faux(`Ce trait passe bien par ${nom}, mais il n’est pas perpendiculaire à AB. L’équerre est-elle appuyée sur AB ?`, surTraits(penches))
    }
    if (courts.length > 0) {
      return faux(`La perpendiculaire en ${nom} est bien trop courte pour la hauteur de la virole. Prolongez-la.`, surTraits(courts))
    }
    const aCote = autres.filter((s) => distanceDroite(pied, s.a, s.b) <= 5 && atteint(s, pied) && distance(s.a, s.b) >= 20)
    if (aCote.length > 0) {
      return faux(
        `Ce trait passe à côté de ${nom}. Attendez le cercle orange avant de placer l’équerre.`,
        [...surTraits(aCote), ...surPoints([pied])],
      )
    }
  }
  if (!fait(enA) && !fait(enB)) {
    return faux('Il n’y a pas encore de perpendiculaire aux extrémités de AB.', surPoints([base.a, base.b]))
  }
  const [faite, manque] = fait(enA) ? ['A', 'B'] : ['B', 'A']
  return faux(`La perpendiculaire en ${faite} est juste. Et en ${manque} ?`, surPoints([fait(enA) ? base.b : base.a]))
}

function verifierFermeture(traits: readonly Trait[], v: Virole, a: Point): Resultat {
  const { montants, rectangles } = analyser(traits, v, a)
  if (rectangles.length > 0) return JUSTE
  const m = montants[0]!
  const cotes = [
    { nom: 'A', pied: m.a, traits: m.depuisA },
    { nom: 'B', pied: m.b, traits: m.depuisB },
  ].map((c) => {
    const points = marques(traits, c.traits).filter((p) => produit(c.pied, p, m.n) > TOLERANCE)
    return {
      ...c,
      points,
      justes: points.filter((p) => proche(distance(c.pied, p), v.hauteur)),
      hauteur: Math.max(...c.traits.flatMap((s) => [produit(c.pied, s.a, m.n), produit(c.pied, s.b, m.n)])),
    }
  })

  const court = cotes.find((c) => c.hauteur < v.hauteur - TOLERANCE)
  if (court) {
    return faux(`La perpendiculaire en ${court.nom} est plus courte que la hauteur de la virole. Prolongez-la.`, surTraits(court.traits))
  }
  const mauvais = cotes.find((c) => c.justes.length === 0 && c.points.length > 0)
  if (mauvais) {
    const p = mauvais.points.reduce((q, r) =>
      Math.abs(distance(mauvais.pied, r) - v.hauteur) < Math.abs(distance(mauvais.pied, q) - v.hauteur) ? r : q,
    )
    return faux(
      `Ce point est à ${ecrireNombre(distance(mauvais.pied, p), 1)} mm de ${mauvais.nom}. Relisez la hauteur sur la vue de face.`,
      surPoints([p]),
    )
  }
  const vides = cotes.filter((c) => c.justes.length === 0)
  if (vides.length === 2) {
    return faux('La hauteur n’est pas encore reportée sur les perpendiculaires.', surTraits([...m.depuisA, ...m.depuisB]))
  }
  if (vides.length === 1) {
    const fait = cotes.find((c) => c.justes.length > 0)!
    return faux(`La hauteur est juste au-dessus de ${fait.nom}. Et sur la perpendiculaire en ${vides[0]!.nom} ?`, surPoints([vides[0]!.pied]))
  }
  const [d, c] = [cotes[0]!.justes, cotes[1]!.justes]
  const hauts = traits.filter(
    (s): s is Segment =>
      estSegment(s) &&
      [d, c].every((points) => points.some((p) => distanceDroite(p, s.a, s.b) <= 5 && atteint(s, p))),
  )
  if (hauts.length > 0) {
    return faux(
      'Le quatrième côté passe tout près des bons points, mais pas exactement dessus. Attendez le cercle orange avant de cliquer.',
      [...surTraits(hauts), ...surPoints([d[0]!, c[0]!])],
    )
  }
  return faux('Les deux hauteurs sont justes. Il reste à fermer le rectangle, d’un point à l’autre.', surPoints([d[0]!, c[0]!]))
}

function verifierDiagonales(traits: readonly Trait[], v: Virole, a: Point, mesures: Mesures): Resultat {
  const { rectangles } = analyser(traits, v, a)
  if (rectangles.some((r) => comparaisonAuCompas(traits, r) === 'faite')) return JUSTE
  const r = rectangles[0]!

  if (mesures.ac.trim() !== '' || mesures.bd.trim() !== '') {
    const [ac, bd] = [lireNombre(mesures.ac), lireNombre(mesures.bd)]
    if (ac === null || bd === null) return faux('Écrivez les deux longueurs en millimètres, par exemple 152,4.')
    const fausses = [
      { nom: 'AC', juste: proche(ac, distance(r.a, r.c)), bouts: [r.a, r.c] },
      { nom: 'BD', juste: proche(bd, distance(r.b, r.d)), bouts: [r.b, r.d] },
    ].filter((m) => !m.juste)
    if (fausses.length === 0) return JUSTE
    return faux(
      `La mesure de ${fausses.map((m) => m.nom).join(' et de ')} ne correspond pas à votre tracé. Le zéro est-il bien sur le premier coin ? Zoomez pour lire au millimètre.`,
      surPoints(fausses.flatMap((m) => m.bouts)),
    )
  }
  if (comparaisonAuCompas(traits, r) === 'moitie') {
    return faux(
      'Une diagonale est prise au compas. Reportez la même ouverture sur l’autre : l’arc passe-t-il par le coin opposé ?',
    )
  }
  return faux(
    'Je ne vois pas encore de comparaison. Tracez un arc pour chaque diagonale, avec la même ouverture, ou écrivez les deux longueurs lues à la règle.',
    surPoints([r.a, r.b, r.c, r.d]),
  )
}

/** Une diagonale prise au compas, puis la même ouverture portée sur l'autre. */
function comparaisonAuCompas(traits: readonly Trait[], r: Rectangle): 'faite' | 'moitie' | 'rien' {
  const arcs = traits.filter(estArc)
  const portes = (paires: [Point, Point][]) =>
    arcs.filter((t) => paires.some(([o, p]) => distance(t.centre, o) <= PRECISION && passeSous(t, p)))
  const surAC = portes([[r.a, r.c], [r.c, r.a]])
  const surBD = portes([[r.b, r.d], [r.d, r.b]])
  if (surAC.some((t) => surBD.some((q) => Math.abs(t.rayon - q.rayon) <= PRECISION))) return 'faite'
  return surAC.length + surBD.length > 0 ? 'moitie' : 'rien'
}

/** Vrai si l'arc tracé passe par le point, à la tolérance près. */
function passeSous(t: Arc, p: Point): boolean {
  if (!proche(distance(t.centre, p), t.rayon)) return false
  const marge = TOLERANCE / t.rayon
  const angle = normaliserAngle(Math.atan2(p.y - t.centre.y, p.x - t.centre.x) - t.debut)
  return angle <= t.etendue + marge || angle >= TOUR - marge
}

function verifierContour(traits: readonly Trait[], v: Virole, a: Point): Resultat {
  const { rectangles } = analyser(traits, v, a)
  const essais = rectangles.map((r) => contour(traits, r))
  return essais.find((e) => e.juste) ?? essais[0]!
}

function contour(traits: readonly Trait[], r: Rectangle): Resultat {
  const cotes: [string, Point, Point][] = [
    ['AB', r.a, r.b],
    ['BC', r.b, r.c],
    ['CD', r.c, r.d],
    ['DA', r.d, r.a],
  ]
  const forts = traits.filter((t): t is Segment => estSegment(t) && t.crayon === 'fort')
  const manquants: string[] = []
  const reperes: Repere[] = []
  for (const [nom, p, q] of cotes) {
    const surLigne = forts.filter((s) => passePar(s, p) && passePar(s, q))
    const u = direction(p, q)
    const bornes = (s: Segment) => {
      const [k1, k2] = [produit(p, s.a, u), produit(p, s.b, u)]
      return [Math.min(k1, k2), Math.max(k1, k2)] as const
    }
    const longueur = distance(p, q)
    const entier = surLigne.find((s) => bornes(s)[0] <= TOLERANCE && bornes(s)[1] >= longueur - TOLERANCE)
    if (!entier) {
      manquants.push(nom)
      reperes.push(...surPoints([p, q]))
    } else if (bornes(entier)[0] < -TOLERANCE || bornes(entier)[1] > longueur + TOLERANCE) {
      return faux(
        `Le trait fort du côté ${nom} dépasse les coins : on couperait trop loin. Annulez-le, puis arrêtez-vous sur le coin.`,
        surTraits([entier]),
      )
    }
  }
  if (manquants.length === 0) return JUSTE
  if (manquants.length === 4) {
    return faux('Le contour n’est pas encore en trait fort. Choisissez « Trait fort », puis repassez les quatre côtés.')
  }
  return faux(
    `Il manque du trait fort sur ${manquants.length === 1 ? 'le côté' : 'les côtés'} ${manquants.join(', ')}. Chaque trait doit aller d’un coin à l’autre.`,
    reperes,
  )
}
