import { intersections } from './intersections'
import { EPSILON, TOUR, arc, cercle, distance, normaliserAngle, segment, type Point, type Trait } from './traits'

export type Bout = 'debut' | 'fin'

/** Bout du trait le plus proche, ou null pour un cercle entier. */
export function boutProche(t: Trait, p: Point): Bout | null {
  if (t.type === 'courbe' || (t.type === 'arc' && t.etendue >= TOUR)) return null
  const [a, b] = bouts(t)
  return distance(p, a) <= distance(p, b) ? 'debut' : 'fin'
}

export function bouts(t: Trait): [Point, Point] {
  if (t.type === 'courbe') return [t.points[0]!, t.points.at(-1)!]
  if (t.type === 'segment') return [t.a, t.b]
  const sur = (a: number) => ({ x: t.centre.x + t.rayon * Math.cos(a), y: t.centre.y + t.rayon * Math.sin(a) })
  return [sur(t.debut), sur(t.debut + t.etendue)]
}

/**
 * Déplace un bout le long du trait, jusqu'à l'endroit visé (décision D106). Il s'arrête exactement
 * sur un croisement proche. Null si le trait n'aurait plus de longueur.
 */
export function prolonger(t: Trait, bout: Bout, p: Point, autres: readonly Trait[], rayon: number): Trait | null {
  if (t.type === 'courbe') return null
  const proche = (support: Trait, libre: Point) =>
    autres
      .flatMap((a) => intersections(support, a))
      .filter((q) => distance(q, libre) <= rayon)
      .sort((x, y) => distance(x, libre) - distance(y, libre))[0] ?? libre

  if (t.type === 'segment') {
    const [fixe, mobile] = bout === 'fin' ? [t.a, t.b] : [t.b, t.a]
    const n = distance(fixe, mobile)
    const [ux, uy] = [(mobile.x - fixe.x) / n, (mobile.y - fixe.y) / n]
    const avance = (p.x - fixe.x) * ux + (p.y - fixe.y) * uy
    const a = (k: number) => ({ x: fixe.x + k * ux, y: fixe.y + k * uy })
    if (avance <= EPSILON) return null
    const q = proche(segment(fixe, a(avance + 2 * rayon + 1)), a(avance))
    if (distance(q, fixe) <= EPSILON) return null
    return bout === 'fin' ? segment(fixe, q, t.crayon) : segment(q, fixe, t.crayon)
  }

  const libre = Math.atan2(p.y - t.centre.y, p.x - t.centre.x)
  const vise = proche(cercle(t.centre, t.rayon), {
    x: t.centre.x + t.rayon * Math.cos(libre),
    y: t.centre.y + t.rayon * Math.sin(libre),
  })
  const angle = Math.atan2(vise.y - t.centre.y, vise.x - t.centre.x)
  const etendue = bout === 'fin' ? normaliserAngle(angle - t.debut) : normaliserAngle(t.debut + t.etendue - angle)
  if (etendue * t.rayon <= EPSILON) return null
  return arc(t.centre, t.rayon, bout === 'fin' ? t.debut : angle, etendue, t.crayon)
}
