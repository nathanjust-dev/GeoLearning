import type { Repere } from '../dessin/Feuille'
import { intersections, toutesIntersections } from '../geometrie/intersections'
import { distance, segment, type Arc, type Point, type Segment, type Trait } from '../geometrie/traits'
import type { Exercice, Resultat } from './types'

/**
 * Écart maximal (mm) entre un point construit et sa position exacte. L'accrochage donne des
 * points exacts, donc cette valeur refuse ce qui est posé à l'œil (décisions D22 et D44).
 */
export const PRECISION = 1e-3

const JUSTE: Resultat = { juste: true }
const faux = (message: string, reperes: Repere[] = []): Resultat => ({ juste: false, message, reperes })
const surPoints = (points: Point[]): Repere[] => points.map((point) => ({ type: 'point', point }))
const surTraits = (traits: Trait[]): Repere[] => traits.map((trait) => ({ type: 'trait', trait }))

export function solutionMediatrice(a: Point, b: Point): Trait[] {
  const [cx, cy] = [(a.x + b.x) / 2, (a.y + b.y) / 2]
  const k = 90 / distance(a, b)
  const [nx, ny] = [-(b.y - a.y) * k, (b.x - a.x) * k]
  return [segment({ x: cx - nx, y: cy - ny }, { x: cx + nx, y: cy + ny })]
}

export function creerMediatrice(a: Point, b: Point): Exercice {
  return {
    donnees: {
      largeur: 420,
      hauteur: 297,
      points: [
        { nom: 'A', position: a },
        { nom: 'B', position: b },
      ],
      traits: [segment(a, b)],
    },
    resultat: () => solutionMediatrice(a, b),
    etapes: [
      {
        titre: 'Un premier point',
        consigne: 'Construisez un point situé à la même distance de A et de B.',
        verifier: (traits) => verifierPoints(traits, a, b, 1),
        question: 'Quelle figure réunit tous les points situés à une même distance de A ?',
        methode:
          'Tracez un arc ou un cercle de centre A, avec un rayon plus grand que la moitié de AB. Cliquez le cadenas pour garder ce rayon, puis recommencez depuis B. Leur croisement est le point cherché.',
      },
      {
        titre: 'Un second point',
        consigne: 'Construisez un autre point situé à la même distance de A et de B.',
        verifier: (traits) => verifierPoints(traits, a, b, 2),
        question: 'Deux cercles de même rayon qui se coupent ont combien de points communs ?',
        methode:
          'Recommencez de l’autre côté de AB : un arc depuis A, un arc depuis B, avec le même rayon pour les deux. Deux cercles entiers donnent les deux points d’un coup.',
      },
      {
        titre: 'La médiatrice',
        consigne: 'Tracez la médiatrice. Elle doit traverser le segment AB.',
        verifier: (traits) => verifierDroite(traits, a, b),
        question: 'Combien de points faut-il pour tracer une droite sans hésiter ?',
        methode:
          'Prenez l’outil Droite. Cliquez un croisement, puis l’autre, en attendant à chaque fois le carré vert.',
      },
    ],
  }
}

/** Points construits par l'élève à égale distance de A et de B. */
export function pointsEquidistants(traits: readonly Trait[], a: Point, b: Point): Point[] {
  return toutesIntersections(traits).filter((p) => Math.abs(distance(p, a) - distance(p, b)) <= PRECISION)
}

function verifierPoints(traits: readonly Trait[], a: Point, b: Point, attendus: number): Resultat {
  const trouves = pointsEquidistants(traits, a, b)
  if (trouves.length >= attendus) return JUSTE

  const arcs = traits.filter((t): t is Arc => t.type === 'arc')
  const centresSur = (p: Point) => arcs.filter((t) => distance(t.centre, p) <= PRECISION)
  const [depuisA, depuisB] = [centresSur(a), centresSur(b)]

  if (arcs.length === 0) {
    return faux('Il n’y a encore aucun arc sur la feuille. Quel tracé garde une même distance autour d’un point ?')
  }
  if (depuisA.length === 0 && depuisB.length === 0) {
    return faux(
      'Vos arcs ne partent ni de A ni de B. Où faut-il placer le centre pour garder une distance à A ?',
      surPoints(arcs.map((t) => t.centre)),
    )
  }
  if (depuisA.length === 0 || depuisB.length === 0) {
    const [fait, manque] = depuisA.length ? ['A', 'B'] : ['B', 'A']
    return faux(`Vous avez tracé depuis ${fait}. Et depuis ${manque} ?`, surPoints([depuisA.length ? b : a]))
  }

  const decales = depuisA.flatMap((ta) =>
    depuisB
      .flatMap((tb) => intersections(ta, tb))
      .filter((p) => Math.abs(distance(p, a) - distance(p, b)) > PRECISION),
  )
  const decale = decales[0]
  if (decale) {
    const proche = distance(decale, a) < distance(decale, b) ? 'A' : 'B'
    return faux(
      `Ce croisement est plus près de ${proche} : les deux arcs n’ont pas le même rayon. L’avez-vous gardé avec le cadenas entre A et B ?`,
      surPoints(decales),
    )
  }

  if (trouves.length === 1) {
    return faux(
      'Votre premier point est juste, mais il est seul. Où les deux arcs peuvent-ils encore se croiser ?',
      surPoints(trouves),
    )
  }

  const paires = depuisA.flatMap((ta) =>
    depuisB.filter((tb) => Math.abs(ta.rayon - tb.rayon) <= PRECISION).map((tb) => [ta, tb] as const),
  )
  if (paires.length === 0) {
    return faux(
      'L’arc tracé depuis A et celui tracé depuis B n’ont pas le même rayon. Que faut-il garder identique ?',
      surTraits([...depuisA, ...depuisB]),
    )
  }
  if (paires.every(([ta]) => ta.rayon <= distance(a, b) / 2)) {
    return faux(
      'Le rayon est trop petit : même en faisant un tour complet, ces arcs ne se croiseraient pas. Comparez-le à la moitié de AB.',
      surTraits(paires.flat()),
    )
  }
  return faux(
    'Le rayon est bon, mais les arcs sont trop courts : ils ne se croisent pas encore. Prolongez-les.',
    surTraits(paires.flat()),
  )
}

function verifierDroite(traits: readonly Trait[], a: Point, b: Point): Resultat {
  const segments = traits.filter((t): t is Segment => t.type === 'segment')
  if (segments.length === 0) {
    return faux('Vos deux points sont justes, mais aucune droite n’est encore tracée.')
  }

  const { exacts, traverse } = droitesExactes(traits, a, b)
  if (exacts.some(traverse)) return JUSTE
  if (exacts.length > 0) {
    return faux('La droite est bien placée, mais elle s’arrête avant de traverser AB. Prolongez-la.', surTraits(exacts))
  }

  const points = pointsEquidistants(traits, a, b)
  const passePar = (s: Segment, p: Point) => ecartDroite(p, s) <= PRECISION
  const parUnPoint = segments.filter((s) => points.some((p) => passePar(s, p)))
  if (parUnPoint.length > 0) {
    const s = parUnPoint[0]!
    return faux(
      'Cette droite passe par un de vos croisements, mais elle manque l’autre.',
      [...surTraits([s]), ...surPoints(points.filter((p) => !passePar(s, p)))],
    )
  }
  const presque = segments.filter((s) => points.every((p) => ecartDroite(p, s) <= 5))
  if (presque.length > 0) {
    return faux(
      'Cette droite passe tout près de vos croisements, mais pas exactement dessus. A-t-elle été placée à l’œil ? Attendez le carré vert avant de cliquer.',
      [...surTraits([presque[0]!]), ...surPoints(points)],
    )
  }
  return faux(
    'Cette droite n’est pas la médiatrice. Je ne reconnais pas la cause de l’erreur : comparez sa position avec les points que vous avez construits.',
    surTraits(segments),
  )
}

/** Traits droits posés exactement sur la médiatrice, et test « ce trait traverse AB ». */
export function droitesExactes(traits: readonly Trait[], a: Point, b: Point) {
  const milieu = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  const ab = distance(a, b)
  const [ux, uy] = [(b.x - a.x) / ab, (b.y - a.y) / ab]
  /** Position le long de AB (0 = sur la médiatrice) et de part et d'autre de AB. */
  const ecart = (p: Point) => (p.x - milieu.x) * ux + (p.y - milieu.y) * uy
  const cote = (p: Point) => (p.y - milieu.y) * ux - (p.x - milieu.x) * uy
  const traverse = (s: Segment) => Math.min(cote(s.a), cote(s.b)) < -1 && Math.max(cote(s.a), cote(s.b)) > 1
  const exacts = traits.filter(
    (s): s is Segment => s.type === 'segment' && Math.abs(ecart(s.a)) <= PRECISION && Math.abs(ecart(s.b)) <= PRECISION,
  )
  return { exacts, traverse }
}

function ecartDroite(p: Point, s: Segment): number {
  return Math.abs((s.b.x - s.a.x) * (p.y - s.a.y) - (s.b.y - s.a.y) * (p.x - s.a.x)) / distance(s.a, s.b)
}

/** Figure du premier essai, puis figures nouvelles (décision D25). Longueurs en mm entiers. */
export function segmentDeDepart(essai: number, hasard: () => number = Math.random): [Point, Point] {
  if (essai === 0) return [{ x: 150, y: 165 }, { x: 270, y: 135 }]
  const longueur = 90 + Math.round(hasard() * 70)
  const angle = (hasard() - 0.5) * Math.PI
  const centre = { x: 185 + hasard() * 50, y: 138 + hasard() * 20 }
  const [dx, dy] = [(longueur / 2) * Math.cos(angle), (longueur / 2) * Math.sin(angle)]
  return [
    { x: centre.x - dx, y: centre.y - dy },
    { x: centre.x + dx, y: centre.y + dy },
  ]
}
