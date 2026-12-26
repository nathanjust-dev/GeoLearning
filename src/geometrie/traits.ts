/** Toutes les longueurs sont en millimètres, tous les angles en radians. */
export interface Point {
  x: number
  y: number
}

/** Trait fin pour construire, trait fort pour le contour final (décision D15). */
export type Crayon = 'fin' | 'fort'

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

export type Trait = Segment | Arc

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
  const { centre, rayon, debut, etendue } = trait
  if (Math.abs(distance(p, centre) - rayon) > EPSILON) return false
  const tolerance = EPSILON / rayon
  const angle = normaliserAngle(Math.atan2(p.y - centre.y, p.x - centre.x) - debut)
  return angle <= etendue + tolerance || angle >= TOUR - tolerance
}

export function longueurTrait(trait: Trait): number {
  return trait.type === 'segment' ? distance(trait.a, trait.b) : trait.rayon * trait.etendue
}
