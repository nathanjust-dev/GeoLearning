import { distance, type Point, type Trait } from '../geometrie/traits'
import { reperesLe } from './verification'

/** Cadre qui contient toute la figure, aux proportions des vignettes. */
export function cadreDe({ donnees, resultat }: { donnees: readonly Trait[]; resultat: readonly Trait[] }): string {
  const points: Point[] = [...donnees, ...resultat].flatMap((t) => reperesLe(t, 6))
  const [x1, x2] = [Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x))]
  const [y1, y2] = [Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y))]
  const marge = 0.08 * distance({ x: x1, y: y1 }, { x: x2, y: y2 }) + 6
  return `${x1 - marge} ${y1 - marge} ${x2 - x1 + 2 * marge} ${y2 - y1 + 2 * marge}`
}
