import { intersections, toutesIntersections } from '../geometrie/intersections'
import { EPSILON, TOUR, arc, distance, distanceDroite, normaliserAngle, segment, type Arc, type Crayon, type Point, type Segment, type Trait } from '../geometrie/traits'
import { accrocher, alignerSurTrait, ecartTrait, petitTrait, pointSurRegle } from './gestes'

/** Ce qui se trouve sous la souris, et pourquoi le tracé s'y accroche. */
export interface Visee {
  point: Point
  /** `point` : point construit. `aligne` : dans le prolongement. `trait` : sur un trait. `libre` : à l'œil. */
  sorte: 'point' | 'aligne' | 'trait' | 'libre'
  /** Point ou trait qui donne l'alignement, pour l'afficher. */
  repere?: Point
}

export function viser(p: Point, points: readonly Point[], traits: readonly Trait[], rayon: number): Visee {
  const point = accrocher(p, points, rayon)
  if (point) return { point, sorte: 'point' }
  const sur = alignerSurTrait(p, traits, rayon)
  return sur ? { point: sur, sorte: 'trait' } : { point: p, sorte: 'libre' }
}

/**
 * Fin d'un trait commencé en `a`. Le prolongement exact n'est proposé que vers un point déjà
 * survolé pendant le tracé (`survoles`) ou le long d'un trait qui passe par `a` : l'élève montre
 * où va sa droite, l'application ne le devine pas (décisions D9 et D96).
 */
export function viserDepuis(
  a: Point,
  p: Point,
  survoles: readonly Point[],
  points: readonly Point[],
  traits: readonly Trait[],
  rayon: number,
): Visee {
  const point = accrocher(p, points, rayon)
  if (point && distance(point, a) > EPSILON) return { point, sorte: 'point' }
  const directions = [
    ...survoles.filter((q) => distance(q, a) > EPSILON),
    ...traits.flatMap((t) =>
      t.type === 'segment' && distanceDroite(a, t.a, t.b) <= EPSILON && ecartTrait(a, t) <= EPSILON
        ? [distance(a, t.a) > distance(a, t.b) ? t.a : t.b]
        : [],
    ),
  ]
  let meilleur: { q: Point; ecart: number } | null = null
  for (const q of directions) {
    const ecart = distanceDroite(p, a, q)
    if (ecart <= rayon && (!meilleur || ecart < meilleur.ecart)) meilleur = { q, ecart }
  }
  if (meilleur) {
    const { q } = meilleur
    const pied = projeter(p, a, q)
    if (distance(pied, a) > EPSILON) {
      return { point: croisementProche(a, q, pied, traits, rayon) ?? pied, sorte: 'aligne', repere: q }
    }
  }
  return viser(p, [], traits, rayon)
}

/** Fin d'un trait d'équerre : toujours sur la perpendiculaire, arrêtée sur un croisement proche. */
export function viserPerpendiculaire(
  a: Point,
  base: Segment,
  p: Point,
  points: readonly Point[],
  traits: readonly Trait[],
  rayon: number,
): Visee {
  const n = distance(base.a, base.b)
  const q = { x: a.x - (base.b.y - base.a.y) / n, y: a.y + (base.b.x - base.a.x) / n }
  const pied = projeter(p, a, q)
  const surLigne = points.filter((c) => distanceDroite(c, a, q) <= EPSILON)
  const point = accrocher(pied, surLigne, rayon) ?? croisementProche(a, q, pied, traits, rayon)
  return point ? { point, sorte: 'point' } : { point: pied, sorte: 'aligne' }
}

function projeter(p: Point, a: Point, q: Point): Point {
  const n = distance(a, q)
  return pointSurRegle(((p.x - a.x) * (q.x - a.x) + (p.y - a.y) * (q.y - a.y)) / n, a, q)
}

/** Croisement de la droite aq avec un trait, près de `p`. */
function croisementProche(a: Point, q: Point, p: Point, traits: readonly Trait[], rayon: number): Point | null {
  const long = distance(a, p) + 10 * rayon + 1
  const sens = (p.x - a.x) * (q.x - a.x) + (p.y - a.y) * (q.y - a.y) < 0 ? -1 : 1
  const guide = segment(a, pointSurRegle(sens * long, a, q))
  return accrocher(p, traits.flatMap((t) => intersections(guide, t)), rayon)
}

/** Bout d'un trait dont la longueur est imposée, dans la direction visée. */
export const aLongueur = (a: Point, vers: Point, longueur: number): Point => pointSurRegle(longueur, a, vers)

/**
 * Trait fini. À longueur imposée, un petit trait fin marque le bout : il crée le croisement dont
 * l'élève a besoin pour continuer (décision D45).
 */
export function traitFini(a: Point, b: Point, crayon: Crayon, marquer: boolean): Trait[] {
  const trait = segment(a, b, crayon)
  return marquer ? [trait, petitTrait(b, a, b, 8, 'fin')] : [trait]
}

/** Droite passant par a et b, prolongée jusqu'aux bords de la feuille (décision D104). */
export function droiteEntiere(a: Point, b: Point, crayon: Crayon, largeur: number, hauteur: number): Segment {
  const n = distance(a, b)
  const [ux, uy] = [(b.x - a.x) / n, (b.y - a.y) / n]
  let [debut, fin] = [-Infinity, Infinity]
  for (const [o, u, max] of [[a.x, ux, largeur], [a.y, uy, hauteur]] as const) {
    if (Math.abs(u) < 1e-12) continue
    const [k1, k2] = [-o / u, (max - o) / u]
    debut = Math.max(debut, Math.min(k1, k2))
    fin = Math.min(fin, Math.max(k1, k2))
  }
  // Les deux points cliqués restent toujours sur la droite, même hors de la feuille.
  return segment(pointSurRegle(Math.min(debut, 0), a, b), pointSurRegle(Math.max(fin, n), a, b), crayon)
}

/** Centres des arcs, sans doublon : on peut s'y accrocher et ils restent visibles (décision D105). */
export function centres(traits: readonly Trait[]): Point[] {
  return traits
    .flatMap((t) => (t.type === 'arc' ? [t.centre] : []))
    .filter((c, i, tous) => tous.findIndex((d) => distance(c, d) <= EPSILON) === i)
}

/** Arc parcouru par la souris, du début jusqu'à l'endroit visé. Revenir en arrière le raccourcit. */
export function arcSuivi(centre: Point, rayon: number, origine: number, parcouru: number, crayon: Crayon): Arc | null {
  const etendue = Math.min(TOUR, Math.abs(parcouru))
  if (!(etendue * rayon > EPSILON)) return null
  return arc(centre, rayon, origine + Math.min(0, parcouru), etendue, crayon)
}

/** Angle ajouté par le dernier mouvement, sans saut au passage de ± π. */
export function suivreAngle(origine: number, parcouru: number, angle: number): number {
  const ecart = normaliserAngle(angle - origine - parcouru + Math.PI) - Math.PI
  return Math.max(-TOUR, Math.min(TOUR, parcouru + ecart))
}

export const pointsConstruits = (donnes: readonly Point[], traits: readonly Trait[]): Point[] => [
  ...donnes,
  ...toutesIntersections(traits),
]
