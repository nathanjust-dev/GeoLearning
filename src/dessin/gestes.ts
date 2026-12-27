import {
  EPSILON,
  TOUR,
  arc,
  distance,
  distanceDroite,
  normaliserAngle,
  segment,
  type Arc,
  type Crayon,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'

/** Point le plus proche dans le rayon d'accrochage, sinon null. */
export function accrocher(p: Point, points: readonly Point[], rayon: number): Point | null {
  let meilleur: Point | null = null
  let ecart = rayon
  for (const q of points) {
    const d = distance(p, q)
    if (d <= ecart) {
      meilleur = q
      ecart = d
    }
  }
  return meilleur
}

/**
 * Endroit le plus proche sur un trait droit, pour aligner exactement la règle ou l'équerre sur
 * une droite déjà tracée. Ce n'est pas un point de construction : le compas ne s'y accroche pas.
 */
export function alignerSurTrait(p: Point, traits: readonly Trait[], rayon: number): Point | null {
  const projections = traits.flatMap((t) => {
    if (t.type !== 'segment') return []
    const k = ((p.x - t.a.x) * (t.b.x - t.a.x) + (p.y - t.a.y) * (t.b.y - t.a.y)) / distance(t.a, t.b)
    return k >= 0 && k <= distance(t.a, t.b) ? [pointSurRegle(k, t.a, t.b)] : []
  })
  return accrocher(p, projections, rayon)
}

/**
 * Position du crayon contre la règle posée sur a et b : distance signée depuis a.
 * Le crayon s'arrête exactement sur un point proche s'il est sur la même droite.
 */
export function avanceSurRegle(
  p: Point,
  a: Point,
  b: Point,
  points: readonly Point[],
  rayon: number,
): number {
  const longueur = distance(a, b)
  const avance = (q: Point) =>
    ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / longueur
  const libre = avance(p)
  const alignes = points.filter((q) => distanceDroite(q, a, b) <= EPSILON)
  const proche = accrocher(pointSurRegle(libre, a, b), alignes, rayon)
  return proche ? avance(proche) : libre
}

export function pointSurRegle(avance: number, a: Point, b: Point): Point {
  const k = avance / distance(a, b)
  return { x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) }
}

/**
 * Équerre posée sur la droite ab (décision D56) : renvoie le pied de la perpendiculaire
 * passant par le point visé, et un second point de cette perpendiculaire, à 100 mm.
 */
export function perpendiculaire(a: Point, b: Point, vise: Point): [Point, Point] {
  const longueur = distance(a, b)
  const [ux, uy] = [(b.x - a.x) / longueur, (b.y - a.y) / longueur]
  const avance = (vise.x - a.x) * ux + (vise.y - a.y) * uy
  const pied = { x: a.x + avance * ux, y: a.y + avance * uy }
  return [pied, { x: pied.x - 100 * uy, y: pied.y + 100 * ux }]
}

/** Petit trait en travers de la droite ab, pour marquer un point par croisement (décision D45). */
export function petitTrait(centre: Point, a: Point, b: Point, taille: number, crayon: Crayon): Segment {
  const k = taille / 2 / distance(a, b)
  const [nx, ny] = [-(b.y - a.y) * k, (b.x - a.x) * k]
  return segment({ x: centre.x - nx, y: centre.y - ny }, { x: centre.x + nx, y: centre.y + ny }, crayon)
}

/** Rotation du compas en cours : l'arc couvre tout ce que la mine a parcouru. */
export interface Rotation {
  origine: number
  courant: number
  min: number
  max: number
}

export function commencerRotation(angle: number): Rotation {
  return { origine: angle, courant: 0, min: 0, max: 0 }
}

export function tourner(r: Rotation, angle: number): Rotation {
  const ecart = angle - (r.origine + r.courant)
  const courant = r.courant + (ecart - TOUR * Math.round(ecart / TOUR))
  return { ...r, courant, min: Math.min(r.min, courant), max: Math.max(r.max, courant) }
}

export function arcDeRotation(
  r: Rotation,
  centre: Point,
  rayon: number,
  crayon: Crayon,
): Arc | null {
  const etendue = r.max - r.min
  if (!(etendue * rayon > EPSILON)) return null
  return arc(centre, rayon, r.origine + r.min, etendue, crayon)
}

/** Distance du point à la partie réellement tracée du trait. */
export function ecartTrait(p: Point, t: Trait): number {
  if (t.type === 'segment') {
    const n = distance(t.a, t.b)
    const k = ((p.x - t.a.x) * (t.b.x - t.a.x) + (p.y - t.a.y) * (t.b.y - t.a.y)) / n
    return distance(p, pointSurRegle(Math.max(0, Math.min(n, k)), t.a, t.b))
  }
  const angle = normaliserAngle(Math.atan2(p.y - t.centre.y, p.x - t.centre.x) - t.debut)
  if (angle <= t.etendue) return Math.abs(distance(p, t.centre) - t.rayon)
  const bout = (a: number) => ({ x: t.centre.x + t.rayon * Math.cos(a), y: t.centre.y + t.rayon * Math.sin(a) })
  return Math.min(distance(p, bout(t.debut)), distance(p, bout(t.debut + t.etendue)))
}
