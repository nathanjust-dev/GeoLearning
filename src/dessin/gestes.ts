import {
  EPSILON,
  TOUR,
  arc,
  distance,
  distanceDroite,
  type Arc,
  type Crayon,
  type Point,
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
