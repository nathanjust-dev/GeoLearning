import { ecartTrait } from '../dessin/gestes'
import { toutesIntersections } from '../geometrie/intersections'
import {
  distance,
  distanceDroite,
  estSurTrait,
  suivreCourbe,
  type Arc,
  type Courbe,
  type Point,
  type Trait,
} from '../geometrie/traits'
import type { Critere } from '../niveaux/correction'
import { JUSTE, TROP_PRES, estArc, faux, surPoints, surTraits } from '../niveaux/droites'
import { PRECISION } from '../niveaux/mediatrice'
import type { Exercice, Resultat } from '../niveaux/types'
import type { EtapeTrace, Exigence, Plan } from './plan'

/** Distance sous laquelle un croisement manqué est sans doute dû à un placement à l'œil. */
const PRESQUE = 3

/** Points construits : croisements des données et des traits de l'élève. */
export const construits = (plan: Plan, traits: readonly Trait[]) => toutesIntersections([...plan.donnes, ...traits])

// --- Le résultat -------------------------------------------------------------

/** Points régulièrement espacés le long d'un trait, bouts compris. */
export function reperesLe(t: Trait, pas = 2): Point[] {
  if (t.type === 'courbe') return suivreCourbe(t)
  const n = Math.max(4, Math.ceil((t.type === 'segment' ? distance(t.a, t.b) : t.rayon * t.etendue) / pas))
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n
    if (t.type === 'segment') return { x: t.a.x + k * (t.b.x - t.a.x), y: t.a.y + k * (t.b.y - t.a.y) }
    const angle = t.debut + k * t.etendue
    return { x: t.centre.x + t.rayon * Math.cos(angle), y: t.centre.y + t.rayon * Math.sin(angle) }
  })
}

/** Vrai si les deux traits sont portés par la même droite ou le même cercle. */
export function memeSupport(t: Trait, attendu: Trait, tolerance: number): boolean {
  if (t.type === 'segment' && attendu.type === 'segment') {
    return [attendu.a, attendu.b].every((p) => distanceDroite(p, t.a, t.b) <= tolerance)
  }
  if (t.type === 'arc' && attendu.type === 'arc') {
    return distance(t.centre, attendu.centre) <= tolerance && Math.abs(t.rayon - attendu.rayon) <= tolerance
  }
  return false
}

/** La courbe de l'élève passe par tous les points attendus, dans l'ordre, sans s'en écarter. */
function memeCourbe(t: Courbe, attendue: Courbe): boolean {
  const boucle = distance(attendue.points[0]!, attendue.points.at(-1)!) <= PRECISION
  const cibles = boucle ? attendue.points.slice(0, -1) : attendue.points
  const rangs = cibles.map((c) => t.points.findIndex((p) => distance(p, c) <= PRECISION))
  if (rangs.includes(-1)) return false
  if (boucle && distance(t.points[0]!, t.points.at(-1)!) > PRECISION) return false
  const suite = boucle ? [...rangs, rangs[0]!] : rangs
  const montees = suite.slice(1).filter((r, i) => r > suite[i]!).length
  const n = suite.length - 1
  const enOrdre = boucle ? montees === n - 1 || montees === 1 : montees === n || montees === 0
  return enOrdre && t.points.every((p) => ecartTrait(p, attendue) <= 0.5)
}

type Attendu = Extract<Exigence, { type: 'trait' }>

/** Vrai si ces traits recouvrent le trait attendu. */
function recouvre(traits: readonly Trait[], { trait, passe, borne, tolerance = PRECISION }: Attendu): boolean {
  if (trait.type === 'courbe') return traits.some((t) => t.type === 'courbe' && memeCourbe(t, trait))
  const portes = traits.filter((t) => memeSupport(t, trait, tolerance))
  return (borne ? reperesLe(trait) : passe).every((p) => portes.some((t) => ecartTrait(p, t) <= 2 * tolerance))
}

const attendusDe = (e: EtapeTrace) => e.exigences.filter((x): x is Attendu => x.type === 'trait')

// --- Vérification d'une étape --------------------------------------------------------------

function remplie(e: Exigence, points: readonly Point[], traits: readonly Trait[]): boolean {
  switch (e.type) {
    case 'point':
      return points.some((p) => distance(p, e.point) <= (e.tolerance ?? PRECISION))
    case 'ligne':
      return (
        points.some((p) => distanceDroite(p, e.a, e.b) <= PRECISION && distance(p, e.sauf) > TROP_PRES) ||
        traits.some((t) => t.type === 'segment' && [t.a, t.b].every((p) => distanceDroite(p, e.a, e.b) <= PRECISION))
      )
    case 'condition':
      return e.remplie(points)
    case 'trait':
      return recouvre(traits, e)
  }
}

/** Un côté déjà donné par l'énoncé fait partie du résultat : l'élève n'a pas à le repasser (D118). */
const visibles = (plan: Plan, traits: readonly Trait[]) => [...plan.donnes, ...traits]

/**
 * Vérifie le résultat, pas la suite des traits (décision D22). Une étape est juste si ses points sont
 * construits, ou si le résultat final l'est déjà par une autre méthode.
 */
export function verifierEtape(plan: Plan, rang: number, traits: readonly Trait[]): Resultat {
  const points = construits(plan, traits)
  const etape = plan.etapes[rang]!
  const derniere = plan.etapes.at(-1)!
  const poses = visibles(plan, traits)
  if ([etape, derniere].some((e) => e.exigences.every((x) => remplie(x, points, poses)))) return JUSTE
  if (traits.length === 0)
    return faux('Rien n’est encore tracé. Relisez la consigne : quel point faut-il construire en premier ?')

  const manquantes = etape.exigences.filter((x) => !remplie(x, points, poses))
  if (manquantes.every((x) => x.type === 'trait')) return expliquerContour(manquantes, traits)
  return expliquerManque(plan, etape, manquantes, points, traits)
}

function expliquerContour(manquantes: Attendu[], traits: readonly Trait[]): Resultat {
  const courts = traits.filter((t) => manquantes.some((m) => memeSupport(t, m.trait, m.tolerance ?? PRECISION)))
  if (courts.length > 0) {
    return faux('Ce trait est bien placé, mais il s’arrête trop tôt. Prolongez-le.', surTraits(courts))
  }
  if (manquantes.some((m) => m.trait.type === 'courbe')) {
    return faux(
      'La courbe doit passer par tous les points construits, dans l’ordre et en une seule fois. Attendez le carré vert à chaque clic.',
      surTraits(traits.filter((t) => t.type === 'courbe')),
    )
  }
  const n = manquantes.length
  return faux(
    `Il manque encore ${n > 1 ? `${n} traits` : 'un trait'} du résultat, ou ${n > 1 ? 'ils ne passent' : 'il ne passe'} pas exactement par les points construits.`,
  )
}

/** Causes reconnues sans donner la solution : les repères ne montrent que les traits de l'élève (D24). */
function expliquerManque(
  plan: Plan,
  etape: EtapeTrace,
  manquantes: readonly Exigence[],
  points: readonly Point[],
  traits: readonly Trait[],
): Resultat {
  const cibles = manquantes.flatMap((x) => (x.type === 'point' ? [x.point] : []))
  const donnes = plan.points.map((p) => p.position)
  const presque = points.filter(
    (p) => cibles.some((c) => distance(p, c) <= PRESQUE) && !donnes.some((d) => distance(p, d) <= PRECISION),
  )
  if (presque.length > 0) {
    return faux(
      'Ce croisement est presque juste, mais pas exactement. Un point a-t-il été placé à l’œil ? Attendez le carré vert avant de cliquer.',
      surPoints(presque),
    )
  }

  // Seuls les gestes qui mènent à un point manquant peuvent expliquer l'erreur.
  const utiles = etape.gestes.filter((g) => cibles.some((c) => estSurTrait(c, g.trait)))
  const memes = traits.filter((t) => utiles.some((g) => memeSupport(t, g.trait, PRECISION)))
  const courts = memes.filter((t) => cibles.some((c) => ecartTrait(c, t) > PRECISION && memeTrace(t, c)))
  if (courts.length > 0) {
    return faux('Ce trait est bien placé, mais il s’arrête avant le croisement. Prolongez-le.', surTraits(courts))
  }
  const arcs = utiles
    .filter((g) => !g.libre)
    .map((g) => g.trait)
    .filter(estArc)
  const rayonFaux = traits
    .filter(estArc)
    .filter(
      (t) => arcs.some((a) => bonCentre(t, a)) && !memes.includes(t) && !arcs.some((a) => memeSupport(t, a, PRECISION)),
    )
  const centresManques = arcs.filter((a) => !memes.some((t) => memeSupport(t, a, PRECISION)))
  if (rayonFaux.length > 0 && centresManques.some((a) => rayonFaux.some((t) => bonCentre(t, a)))) {
    return faux(
      'Cet arc a le bon centre, mais pas le bon rayon. Entre quels points faut-il le prendre ?',
      surTraits(rayonFaux),
    )
  }
  const condition = manquantes.find((x) => x.type === 'condition')
  if (condition) return faux(condition.message)
  const n = cibles.length
  const quoi = n > 1 ? `Il manque encore ${n} croisements` : 'Il manque encore un croisement'
  return faux(
    memes.length > 0
      ? `${quoi} pour cette étape. Une partie du tracé est déjà juste : que faut-il ajouter pour créer ce point ?`
      : `${quoi} pour cette étape. Je ne reconnais pas la cause de l’erreur : relisez la consigne ou demandez un indice. Si vous suivez une autre méthode, continuez : le résultat final sera vérifié aussi.`,
  )
}

const bonCentre = (t: Arc, attendu: Arc) =>
  distance(t.centre, attendu.centre) <= PRECISION && Math.abs(t.rayon - attendu.rayon) > PRECISION

/** Le point est sur la droite ou le cercle du trait, même au-delà de ses bouts. */
const memeTrace = (t: Trait, p: Point) =>
  t.type === 'segment'
    ? distanceDroite(p, t.a, t.b) <= PRECISION
    : t.type === 'arc' && Math.abs(distance(p, t.centre) - t.rayon) <= PRECISION

export function exerciceDe(plan: Plan): Exercice {
  return {
    donnees: plan.donnees,
    precision: plan.precision || undefined,
    remarque: plan.remarque || undefined,
    resultat: () => plan.resultat,
    etapes: plan.etapes.map((e, i) => ({
      titre: e.titre,
      consigne: e.consigne,
      question: e.question,
      methode: e.methode,
      verifier: (traits) => verifierEtape(plan, i, traits),
    })),
  }
}

// --- Examen ----------------------------------------------------------------------------------

/** Bilan d'examen (décision D26) : le résultat, quelle que soit la méthode. */
export function corrigerTrace(plan: Plan, traits: readonly Trait[]): Critere[] {
  const points = construits(plan, traits)
  const derniere = plan.etapes.at(-1)!
  const donnee = (x: Exigence) => x.type === 'trait' && recouvre(plan.donnes, x)
  // Un côté déjà donné par l'énoncé n'est ni à faire, ni à compter.
  const exiges = derniere.exigences.filter((x) => !donnee(x))
  const justes = exiges.filter((x) => remplie(x, points, visibles(plan, traits))).length
  const complete = justes === exiges.length
  return [
    {
      nom: attendusDe(derniere).length > 0 ? 'Figure' : 'Points construits',
      etat: complete ? 'juste' : 'a-revoir',
      message: complete
        ? 'Tous les éléments du résultat sont exactement à leur place.'
        : `${justes === 0 ? 'Aucun élément' : `${justes} élément${justes > 1 ? 's' : ''}`} du résultat sur ${exiges.length} ${justes > 1 ? 'sont' : 'est'} exactement à sa place. Un point placé à l’œil ne compte pas.`,
      reperes: [],
    },
  ]
}
