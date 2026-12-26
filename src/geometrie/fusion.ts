import {
  EPSILON,
  TOUR,
  arc,
  confondus,
  distance,
  distanceDroite,
  longueurTrait,
  normaliserAngle,
  segment,
  type Arc,
  type Segment,
  type Trait,
} from './traits'

/**
 * Ajoute un trait au dessin (décision D41) : les morceaux de même crayon qui se
 * recouvrent ou se prolongent exactement ne forment plus qu'un seul trait.
 */
export function ajouterTrait(traits: readonly Trait[], nouveau: Trait): Trait[] {
  let courant = nouveau
  let restants = [...traits]
  for (;;) {
    const position = restants.findIndex((t) => fusionner(t, courant) !== null)
    const voisin = restants[position]
    if (!voisin) return [...restants, courant]
    courant = fusionner(voisin, courant)!
    restants = restants.filter((_, i) => i !== position)
  }
}

/** Vrai si le trait n'apporte rien : il repasse entièrement sur un trait de même crayon. */
export function estDejaTrace(traits: readonly Trait[], nouveau: Trait): boolean {
  return traits.some((t) => {
    const reunion = fusionner(t, nouveau)
    return reunion !== null && longueurTrait(reunion) - longueurTrait(t) <= EPSILON
  })
}

/** Réunit deux traits en un seul, ou renvoie null s'ils doivent rester séparés. */
export function fusionner(t1: Trait, t2: Trait): Trait | null {
  if (t1.crayon !== t2.crayon) return null
  if (t1.type === 'segment' && t2.type === 'segment') return fusionnerSegments(t1, t2)
  if (t1.type === 'arc' && t2.type === 'arc') return fusionnerArcs(t1, t2)
  return null
}

function fusionnerSegments(s1: Segment, s2: Segment): Segment | null {
  const [long, court] = distance(s1.a, s1.b) >= distance(s2.a, s2.b) ? [s1, s2] : [s2, s1]
  if (distanceDroite(court.a, long.a, long.b) > EPSILON) return null
  if (distanceDroite(court.b, long.a, long.b) > EPSILON) return null

  const longueur = distance(long.a, long.b)
  const avance = (p: { x: number; y: number }) =>
    ((p.x - long.a.x) * (long.b.x - long.a.x) + (p.y - long.a.y) * (long.b.y - long.a.y)) /
    longueur
  const [premier, dernier] =
    avance(court.a) <= avance(court.b) ? [court.a, court.b] : [court.b, court.a]
  if (avance(premier) > longueur + EPSILON || avance(dernier) < -EPSILON) return null

  return segment(
    avance(premier) < 0 ? premier : long.a,
    avance(dernier) > longueur ? dernier : long.b,
    long.crayon,
  )
}

function fusionnerArcs(a1: Arc, a2: Arc): Arc | null {
  if (!confondus(a1.centre, a2.centre) || Math.abs(a1.rayon - a2.rayon) > EPSILON) return null
  return prolonger(a1, a2) ?? prolonger(a2, a1)
}

/** Réunit deux arcs du même cercle si le second commence sur le premier. */
function prolonger(premier: Arc, second: Arc): Arc | null {
  const tolerance = EPSILON / premier.rayon
  let depart = normaliserAngle(second.debut - premier.debut)
  if (depart >= TOUR - tolerance) depart -= TOUR
  if (depart > premier.etendue + tolerance) return null
  const etendue = Math.max(premier.etendue, depart + second.etendue)
  return arc(
    premier.centre,
    premier.rayon,
    premier.debut,
    etendue >= TOUR - tolerance ? TOUR : etendue,
    premier.crayon,
  )
}
