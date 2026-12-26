import {
  EPSILON,
  TOUR,
  arc,
  distance,
  distanceDroite,
  segment,
  type Arc,
  type Point,
  type Segment,
  type Trait,
} from './traits'

/** Efface seulement la partie des traits située sous la gomme, un disque (décision D46). */
export function gommer(traits: readonly Trait[], centre: Point, rayon: number): readonly Trait[] {
  let change = false
  const restants = traits.flatMap((t) => {
    const morceaux = t.type === 'segment' ? gommerSegment(t, centre, rayon) : gommerArc(t, centre, rayon)
    if (!morceaux) return [t]
    change = true
    return morceaux
  })
  return change ? restants : traits
}

/** Renvoie null si la gomme ne touche pas le trait. */
function gommerSegment(s: Segment, centre: Point, rayon: number): Trait[] | null {
  const ecart = distanceDroite(centre, s.a, s.b)
  if (ecart >= rayon) return null
  const longueur = distance(s.a, s.b)
  const ux = (s.b.x - s.a.x) / longueur
  const uy = (s.b.y - s.a.y) / longueur
  const milieu = (centre.x - s.a.x) * ux + (centre.y - s.a.y) * uy
  const demiCorde = Math.sqrt((rayon - ecart) * (rayon + ecart))
  const [debut, fin] = [milieu - demiCorde, milieu + demiCorde]
  if (fin <= 0 || debut >= longueur) return null
  const a = (t: number) => ({ x: s.a.x + t * ux, y: s.a.y + t * uy })
  const morceaux: Trait[] = []
  if (debut > 2 * EPSILON) morceaux.push(segment(s.a, a(debut), s.crayon))
  if (longueur - fin > 2 * EPSILON) morceaux.push(segment(a(fin), s.b, s.crayon))
  return morceaux
}

function gommerArc(t: Arc, centre: Point, rayon: number): Trait[] | null {
  const d = distance(t.centre, centre)
  if (d >= t.rayon + rayon || d <= Math.abs(t.rayon - rayon)) {
    return rayon > t.rayon && d <= rayon - t.rayon ? [] : null
  }
  const cosinus = (d * d + t.rayon * t.rayon - rayon * rayon) / (2 * d * t.rayon)
  const demiAngle = Math.acos(Math.min(1, Math.max(-1, cosinus)))
  const vers = Math.atan2(centre.y - t.centre.y, centre.x - t.centre.x)
  const seuil = (2 * EPSILON) / t.rayon

  // Partie conservée : tout le cercle sauf la zone gommée, limitée à l'arc réellement tracé.
  const debutGarde = (((vers + demiAngle - t.debut) % TOUR) + TOUR) % TOUR
  const etendueGarde = TOUR - 2 * demiAngle
  if (t.etendue >= TOUR) {
    return [arc(t.centre, t.rayon, t.debut + debutGarde, etendueGarde, t.crayon)]
  }
  const morceaux: Trait[] = []
  for (const depart of [debutGarde - TOUR, debutGarde]) {
    const de = Math.max(0, depart)
    const a = Math.min(t.etendue, depart + etendueGarde)
    if (a - de > seuil) morceaux.push(arc(t.centre, t.rayon, t.debut + de, a - de, t.crayon))
  }
  const seul = morceaux[0]
  const intact =
    morceaux.length === 1 && seul?.type === 'arc' && Math.abs(seul.etendue - t.etendue) <= seuil
  return intact ? null : morceaux
}
