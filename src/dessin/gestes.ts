import {
  distance,
  normaliserAngle,
  segment,
  type Crayon,
  type Point,
  type Segment,
  type Trait,
  suivreCourbe,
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
 * Endroit le plus proche sur un trait droit, pour commencer ou finir exactement sur lui.
 */
export function alignerSurTrait(p: Point, traits: readonly Trait[], rayon: number): Point | null {
  const projections = traits.flatMap((t) => {
    if (t.type !== 'segment') return []
    const k = ((p.x - t.a.x) * (t.b.x - t.a.x) + (p.y - t.a.y) * (t.b.y - t.a.y)) / distance(t.a, t.b)
    return k >= 0 && k <= distance(t.a, t.b) ? [pointSurRegle(k, t.a, t.b)] : []
  })
  return accrocher(p, projections, rayon)
}

/** Point situé à `avance` mm de a, vers b. */
export function pointSurRegle(avance: number, a: Point, b: Point): Point {
  const k = avance / distance(a, b)
  return { x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) }
}

/**
 * Angle droit sur la droite ab : renvoie le pied de la perpendiculaire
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

/** Distance du point à la partie réellement tracée du trait. */
export function ecartTrait(p: Point, t: Trait): number {
  if (t.type === 'courbe') {
    const s = suivreCourbe(t)
    return Math.min(...s.slice(1).map((b, i) => (distance(s[i]!, b) > 1e-6 ? ecartTrait(p, segment(s[i]!, b)) : Infinity)))
  }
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
