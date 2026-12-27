import {
  EPSILON,
  confondus,
  distance,
  distanceDroite,
  estSurTrait,
  type Arc,
  type Point,
  type Segment,
  type Trait,
} from './traits'

/** Sinus de l'angle en dessous duquel deux droites sont considérées parallèles. */
const PARALLELES = 1e-9

/**
 * Points où deux traits se croisent réellement (décision D12).
 * Deux traits trop courts pour se toucher n'ont aucun point commun.
 * Deux traits posés l'un sur l'autre n'en créent pas non plus.
 */
export function intersections(t1: Trait, t2: Trait): Point[] {
  return candidats(t1, t2).filter((p) => estSurTrait(p, t1) && estSurTrait(p, t2))
}

/** Tous les croisements d'un dessin, sans doublon. */
export function toutesIntersections(traits: readonly Trait[]): Point[] {
  const points: Point[] = []
  traits.forEach((t1, i) => {
    for (const t2 of traits.slice(i + 1)) {
      for (const p of intersections(t1, t2)) {
        if (!points.some((q) => confondus(p, q))) points.push(p)
      }
    }
  })
  return points
}

function candidats(t1: Trait, t2: Trait): Point[] {
  if (t1.type === 'courbe' || t2.type === 'courbe') return []
  if (t1.type === 'segment') {
    return t2.type === 'segment' ? droiteDroite(t1, t2) : droiteCercle(t1, t2)
  }
  return t2.type === 'segment' ? droiteCercle(t2, t1) : cercleCercle(t1, t2)
}

function droiteDroite(s1: Segment, s2: Segment): Point[] {
  const ux = s1.b.x - s1.a.x
  const uy = s1.b.y - s1.a.y
  const vx = s2.b.x - s2.a.x
  const vy = s2.b.y - s2.a.y
  const determinant = ux * vy - uy * vx
  if (Math.abs(determinant) <= PARALLELES * Math.hypot(ux, uy) * Math.hypot(vx, vy)) return []
  const t = ((s2.a.x - s1.a.x) * vy - (s2.a.y - s1.a.y) * vx) / determinant
  return [{ x: s1.a.x + t * ux, y: s1.a.y + t * uy }]
}

function droiteCercle(s: Segment, c: Arc): Point[] {
  const longueur = distance(s.a, s.b)
  const ux = (s.b.x - s.a.x) / longueur
  const uy = (s.b.y - s.a.y) / longueur
  const avance = (c.centre.x - s.a.x) * ux + (c.centre.y - s.a.y) * uy
  const pied = { x: s.a.x + avance * ux, y: s.a.y + avance * uy }
  return autourDe(pied, { x: ux, y: uy }, distanceDroite(c.centre, s.a, s.b), c)
}

function cercleCercle(c1: Arc, c2: Arc): Point[] {
  const d = distance(c1.centre, c2.centre)
  if (d <= EPSILON) return []
  if (d > c1.rayon + c2.rayon + EPSILON) return []
  if (d < Math.abs(c1.rayon - c2.rayon) - EPSILON) return []

  const ux = (c2.centre.x - c1.centre.x) / d
  const uy = (c2.centre.y - c1.centre.y) / d
  const tangents =
    Math.abs(d - c1.rayon - c2.rayon) <= EPSILON ||
    Math.abs(d - Math.abs(c1.rayon - c2.rayon)) <= EPSILON
  const avance = (d * d + c1.rayon * c1.rayon - c2.rayon * c2.rayon) / (2 * d)
  if (tangents) {
    const versLePoint = Math.sign(avance) * c1.rayon
    return [{ x: c1.centre.x + versLePoint * ux, y: c1.centre.y + versLePoint * uy }]
  }
  const pied = { x: c1.centre.x + avance * ux, y: c1.centre.y + avance * uy }
  return autourDe(pied, { x: -uy, y: ux }, Math.abs(avance), c1)
}

/** Points du cercle situés de part et d'autre du pied de la perpendiculaire abaissée du centre. */
function autourDe(pied: Point, direction: Point, ecart: number, c: Arc): Point[] {
  if (ecart > c.rayon + EPSILON) return []
  if (Math.abs(ecart - c.rayon) <= EPSILON) return [pied]
  const demiCorde = Math.sqrt((c.rayon - ecart) * (c.rayon + ecart))
  return [-demiCorde, demiCorde].map((k) => ({
    x: pied.x + k * direction.x,
    y: pied.y + k * direction.y,
  }))
}
