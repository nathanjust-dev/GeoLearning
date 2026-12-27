import { intersections } from './intersections'
import { EPSILON, TOUR, arc, distance, normaliserAngle, segment, type Point, type Trait } from './traits'

/**
 * Coupe un trait à ses croisements et retire la partie désignée (décision D98). `autres` sont les
 * traits qui le croisent. Sans croisement, tout le trait est retiré.
 */
export function ajuster(t: Trait, p: Point, autres: readonly Trait[]): { retire: Trait; reste: Trait[] } {
  if (t.type === 'courbe') return { retire: t, reste: [] }
  const croisements = autres.flatMap((a) => intersections(t, a))

  if (t.type === 'segment') {
    const n = distance(t.a, t.b)
    const avance = (q: Point) => ((q.x - t.a.x) * (t.b.x - t.a.x) + (q.y - t.a.y) * (t.b.y - t.a.y)) / n
    const { debut, fin } = encadrer(avance(p), croisements.map(avance), 0, n)
    const a = (k: number): Point =>
      k <= 0 ? t.a : k >= n ? t.b : { x: t.a.x + (k / n) * (t.b.x - t.a.x), y: t.a.y + (k / n) * (t.b.y - t.a.y) }
    const morceau = (de: number, vers: number) => segment(a(de), a(vers), t.crayon)
    return {
      retire: morceau(debut, fin),
      reste: [...(debut > EPSILON ? [morceau(0, debut)] : []), ...(n - fin > EPSILON ? [morceau(fin, n)] : [])],
    }
  }

  const angle = (q: Point) => normaliserAngle(Math.atan2(q.y - t.centre.y, q.x - t.centre.x) - t.debut)
  const seuil = EPSILON / t.rayon
  const morceau = (de: number, vers: number) => arc(t.centre, t.rayon, t.debut + de, vers - de, t.crayon)
  if (t.etendue >= TOUR) {
    // Sur un cercle entier, la partie désignée peut passer par l'angle zéro.
    const coupes = croisements.map(angle)
    if (coupes.length < 2) return { retire: t, reste: [] }
    const { debut, fin } = encadrer(angle(p), coupes.flatMap((c) => [c - TOUR, c, c + TOUR]), -TOUR, 2 * TOUR)
    if (fin - debut >= TOUR - seuil) return { retire: t, reste: [] }
    return { retire: morceau(debut, fin), reste: [morceau(fin, debut + TOUR)] }
  }
  // Au-delà du bout, l'angle repart de zéro : on le ramène à l'extrémité la plus proche.
  const libre = angle(p)
  const vise = libre <= t.etendue ? libre : libre > (t.etendue + TOUR) / 2 ? 0 : t.etendue
  const { debut, fin } = encadrer(vise, croisements.map(angle).filter((c) => c <= t.etendue), 0, t.etendue)
  return {
    retire: morceau(debut, fin),
    reste: [...(debut > seuil ? [morceau(0, debut)] : []), ...(t.etendue - fin > seuil ? [morceau(fin, t.etendue)] : [])],
  }
}

/** Croisements situés juste avant et juste après la position visée. */
function encadrer(vise: number, coupes: number[], min: number, max: number) {
  const v = Math.min(max - EPSILON, Math.max(min + EPSILON, vise))
  return {
    debut: Math.max(min, ...coupes.filter((c) => c <= v && c > min + EPSILON)),
    fin: Math.min(max, ...coupes.filter((c) => c > v && c < max - EPSILON)),
  }
}
