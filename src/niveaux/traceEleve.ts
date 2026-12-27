import { longueurDeveloppee, type Virole } from '../calcul/virole'
import { perpendiculaire, petitTrait, pointSurRegle } from '../dessin/gestes'
import { arc, distance, segment, type Crayon, type Point, type Segment, type Trait } from '../geometrie/traits'

/** Pour les tests : refait le tracé d'un élève à partir de la ligne donnée. */
export function tracer(v: Virole, a: Point, { longueur = 0, h1 = v.hauteur, h2 = v.hauteur, sens = 1 } = {}) {
  const l = longueur || Math.round(longueurDeveloppee(v) * 10) / 10
  const vise = { x: a.x + 100, y: a.y }
  const b = pointSurRegle(l, a, vise)
  const marque = petitTrait(b, a, vise, 6, 'fin')
  const lever = (p: Point, h: number): [Point, Segment] => {
    const [pied, haut] = perpendiculaire(a, b, p)
    const k = (sens * -h) / 100
    const sommet = { x: pied.x + k * (haut.x - pied.x), y: pied.y + k * (haut.y - pied.y) }
    const bout = { x: pied.x + k * 1.2 * (haut.x - pied.x), y: pied.y + k * 1.2 * (haut.y - pied.y) }
    return [sommet, segment(pied, bout)]
  }
  const [d, mA] = lever(a, h1)
  const [c, mB] = lever(b, h2)
  const arcVers = (o: Point, p: Point) =>
    arc(o, distance(o, p), Math.atan2(p.y - o.y, p.x - o.x) - 0.1, 0.2)
  const contour = (crayon: Crayon) => [segment(a, b, crayon), segment(b, c, crayon), segment(c, d, crayon), segment(d, a, crayon)]
  return {
    b, c, d,
    base: [marque] as Trait[],
    montants: [mA, mB] as Trait[],
    hauteurs: [arcVers(a, d), arcVers(b, c)] as Trait[],
    haut: segment(d, c) as Trait,
    diagonales: [arcVers(a, c), arcVers(b, d)] as Trait[],
    contour: contour('fort') as Trait[],
  }
}
