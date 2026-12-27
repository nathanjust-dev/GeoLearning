/** Toutes les longueurs sont en millimètres, tous les angles en radians. */
export interface Point {
  x: number
  y: number
}

/** Trait fin pour construire, trait fort pour le contour final (D15), trait mixte pour les axes (D113). */
export type Crayon = 'fin' | 'fort' | 'axe'

export interface Segment {
  type: 'segment'
  a: Point
  b: Point
  crayon: Crayon
}

/** Arc parcouru dans le sens des angles croissants. Un cercle entier a une étendue de 2π. */
export interface Arc {
  type: 'arc'
  centre: Point
  rayon: number
  debut: number
  etendue: number
  crayon: Crayon
}

/**
 * Courbe lisse passant par des points construits, comme avec un pistolet ou une latte souple (D115).
 * Entre deux points, son tracé est approché : elle ne crée donc aucun croisement.
 */
export interface Courbe {
  type: 'courbe'
  points: readonly Point[]
  crayon: Crayon
}

export type Trait = Segment | Arc | Courbe

export const TOUR = 2 * Math.PI

/**
 * Écart (mm) en dessous duquel deux positions sont confondues.
 * Il absorbe les arrondis de l'ordinateur. Ce n'est pas la tolérance de l'exercice.
 */
export const EPSILON = 1e-6

export function segment(a: Point, b: Point, crayon: Crayon = 'fin'): Segment {
  if (!(distance(a, b) > EPSILON)) throw new RangeError('Un segment doit avoir une longueur')
  return { type: 'segment', a, b, crayon }
}

export function arc(
  centre: Point,
  rayon: number,
  debut: number,
  etendue: number,
  crayon: Crayon = 'fin',
): Arc {
  if (!(rayon > EPSILON)) throw new RangeError('Le rayon doit être positif')
  if (!(etendue > 0)) throw new RangeError("L'étendue d'un arc doit être positive")
  return {
    type: 'arc',
    centre,
    rayon,
    debut: normaliserAngle(debut),
    etendue: Math.min(etendue, TOUR),
    crayon,
  }
}

export function cercle(centre: Point, rayon: number, crayon: Crayon = 'fin'): Arc {
  return arc(centre, rayon, 0, TOUR, crayon)
}

export function courbe(points: readonly Point[], crayon: Crayon = 'fin'): Courbe {
  if (points.length < 3) throw new RangeError('Une courbe passe par au moins trois points')
  return { type: 'courbe', points, crayon }
}

export const estFermee = ({ points }: Courbe) => confondus(points[0]!, points.at(-1)!)

/**
 * Morceaux de la courbe : départ, deux points de contrôle, arrivée (courbes de Bézier). La direction en
 * chaque point tient compte de l'écart avec ses voisins : des points inégalement espacés ne font pas de bosse.
 */
export function morceauxCourbe(c: Courbe): [Point, Point, Point, Point][] {
  const p = c.points
  const n = p.length
  // Au-delà d'un bout libre, la courbure est supposée continuer.
  const auDela = (a: Point, b: Point, d: Point): Point => ({ x: 3 * a.x - 3 * b.x + d.x, y: 3 * a.y - 3 * b.y + d.y })
  const lire = (i: number): Point => {
    if (i >= 0 && i < n) return p[i]!
    if (estFermee(c)) return i < 0 ? p[n - 2]! : p[1]!
    if (n < 3) return i < 0 ? p[0]! : p[n - 1]!
    return i < 0 ? auDela(p[0]!, p[1]!, p[2]!) : auDela(p[n - 1]!, p[n - 2]!, p[n - 3]!)
  }
  /** Point de contrôle du côté de `vers`, pour un passage avant, a, vers. */
  const controle = (avant: Point, a: Point, vers: Point): Point => {
    // Racine des écarts : le réglage qui s'éloigne le moins des ellipses et des paraboles du parcours.
    const [d, e] = [Math.sqrt(distance(avant, a)), Math.sqrt(distance(a, vers))]
    if (d <= EPSILON || e <= EPSILON) return { x: a.x + (vers.x - a.x) / 3, y: a.y + (vers.y - a.y) / 3 }
    const pente = (u: number, v: number, w: number) => ((v - u) * (e / d) + (w - v) * (d / e)) / (d + e)
    return { x: a.x + (e / 3) * pente(avant.x, a.x, vers.x), y: a.y + (e / 3) * pente(avant.y, a.y, vers.y) }
  }
  return p.slice(0, -1).map((a, i) => {
    const b = lire(i + 1)
    return [a, controle(lire(i - 1), a, b), controle(lire(i + 2), b, a), b]
  })
}

/** Petits segments qui suivent la courbe, pour la désigner et la mesurer. */
export function suivreCourbe(c: Courbe): Point[] {
  const suite = morceauxCourbe(c).flatMap(([a, u, v, b]) =>
    Array.from({ length: 12 }, (_, i) => {
      const k = i / 12
      const [x, y, z, w] = [(1 - k) ** 3, 3 * k * (1 - k) ** 2, 3 * k * k * (1 - k), k ** 3]
      return { x: x * a.x + y * u.x + z * v.x + w * b.x, y: x * a.y + y * u.y + z * v.y + w * b.y }
    }),
  )
  return [...suite, c.points.at(-1)!]
}

export function distance(p: Point, q: Point): number {
  return Math.hypot(q.x - p.x, q.y - p.y)
}

export function confondus(p: Point, q: Point): boolean {
  return distance(p, q) <= EPSILON
}

/** Ramène un angle entre 0 (inclus) et 2π (exclu). */
export function normaliserAngle(angle: number): number {
  const reste = angle % TOUR
  const positif = reste < 0 ? reste + TOUR : reste
  return positif >= TOUR ? 0 : positif
}

/** Distance d'un point à la droite passant par a et b, prolongée sans limite. */
export function distanceDroite(p: Point, a: Point, b: Point): number {
  const ux = b.x - a.x
  const uy = b.y - a.y
  return Math.abs(ux * (p.y - a.y) - uy * (p.x - a.x)) / Math.hypot(ux, uy)
}

/** Vrai si le point se trouve sur la partie réellement tracée du trait. */
export function estSurTrait(p: Point, trait: Trait): boolean {
  if (trait.type === 'segment') {
    const { a, b } = trait
    const longueur = distance(a, b)
    const avance = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / longueur
    return (
      distanceDroite(p, a, b) <= EPSILON && avance >= -EPSILON && avance <= longueur + EPSILON
    )
  }
  if (trait.type === 'courbe') return false
  const { centre, rayon, debut, etendue } = trait
  if (Math.abs(distance(p, centre) - rayon) > EPSILON) return false
  const tolerance = EPSILON / rayon
  const angle = normaliserAngle(Math.atan2(p.y - centre.y, p.x - centre.x) - debut)
  return angle <= etendue + tolerance || angle >= TOUR - tolerance
}

export function longueurTrait(trait: Trait): number {
  if (trait.type === 'courbe') {
    return suivreCourbe(trait).reduce((l, p, i, s) => l + (i ? distance(s[i - 1]!, p) : 0), 0)
  }
  return trait.type === 'segment' ? distance(trait.a, trait.b) : trait.rayon * trait.etendue
}
