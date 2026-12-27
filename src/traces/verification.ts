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

/** Dépassement admis d'un trait fort au bout du contour, comme pour la virole (D21). */
const DEPASSEMENT = 1
/** Distance sous laquelle un croisement manqué est sans doute dû à un placement à l'œil. */
const PRESQUE = 3

/** Points construits : croisements des données et des traits de l'élève. */
export const construits = (plan: Plan, traits: readonly Trait[]) => toutesIntersections([...plan.donnes, ...traits])

// --- Le résultat en trait fort -------------------------------------------------------------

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

type Fort = Extract<Exigence, { type: 'fort' }>

/** Vrai si ces traits recouvrent le trait attendu. */
function recouvre(traits: readonly Trait[], { trait, passe, borne, tolerance = PRECISION }: Fort): boolean {
  if (trait.type === 'courbe') return traits.some((t) => t.type === 'courbe' && memeCourbe(t, trait))
  const portes = traits.filter((t) => memeSupport(t, trait, tolerance))
  return (borne ? reperesLe(trait) : passe).every((p) => portes.some((t) => ecartTrait(p, t) <= 2 * tolerance))
}

/** Vrai si tout le trait reste sur le résultat attendu. */
const dansLeResultat = (t: Trait, attendus: readonly Fort[]) =>
  reperesLe(t).every((p) =>
    attendus.some(({ trait, borne, tolerance = 0 }) =>
      !borne && trait.type === 'segment'
        ? distanceDroite(p, trait.a, trait.b) <= DEPASSEMENT + tolerance
        : ecartTrait(p, trait) <= DEPASSEMENT + tolerance,
    ),
  )

const forts = (traits: readonly Trait[]) => traits.filter((t) => t.crayon === 'fort')
const attendusDe = (e: EtapeTrace) => e.exigences.filter((x): x is Fort => x.type === 'fort')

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
    case 'fort':
      return recouvre(forts(traits), e)
  }
}

const etapeJuste = (e: EtapeTrace, points: readonly Point[], traits: readonly Trait[]) =>
  e.exigences.every((x) => remplie(x, points, traits)) && (attendusDe(e).length === 0 || enTrop(e, traits).length === 0)

const enTrop = (e: EtapeTrace, traits: readonly Trait[]) =>
  forts(traits).filter((t) => !dansLeResultat(t, attendusDe(e)))

/**
 * Vérifie le résultat, pas la suite des traits (décision D22). Une étape est juste si ses points sont
 * construits, ou si le résultat final l'est déjà par une autre méthode.
 */
export function verifierEtape(plan: Plan, rang: number, traits: readonly Trait[]): Resultat {
  const points = construits(plan, traits)
  const etape = plan.etapes[rang]!
  const derniere = plan.etapes.at(-1)!
  if (etapeJuste(etape, points, traits) || etapeJuste(derniere, points, traits)) return JUSTE
  if (traits.length === 0)
    return faux('Rien n’est encore tracé. Relisez la consigne : quel point faut-il construire en premier ?')

  const manquantes = etape.exigences.filter((x) => !remplie(x, points, traits))
  if (manquantes.length > 0 && manquantes.every((x) => x.type === 'fort')) return expliquerContour(manquantes, traits)
  if (manquantes.length === 0) {
    return faux(
      'Le résultat est là, mais un trait fort dépasse ou n’en fait pas partie. Retirez-le avec Ajuster ou Effacer.',
      surTraits(enTrop(etape, traits)),
    )
  }
  return expliquerManque(plan, etape, manquantes, points, traits)
}

function expliquerContour(manquantes: Fort[], traits: readonly Trait[]): Resultat {
  const fins = manquantes.filter((m) => recouvre(traits, m))
  if (fins.length === manquantes.length) {
    return faux('La figure est juste. Il reste à la repasser en trait fort, partout où elle fait partie du résultat.')
  }
  const courts = forts(traits).filter((t) => manquantes.some((m) => memeSupport(t, m.trait, m.tolerance ?? PRECISION)))
  if (courts.length > 0) return faux('Un trait fort est bien placé, mais il s’arrête trop tôt.', surTraits(courts))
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

/** Bilan d'examen (décision D26) : la figure, quelle que soit la méthode, puis le tracé final. */
export function corrigerTrace(plan: Plan, traits: readonly Trait[]): Critere[] {
  const points = construits(plan, traits)
  const derniere = plan.etapes.at(-1)!
  const exiges = derniere.exigences
  const attendus = attendusDe(derniere)
  const justes = exiges.filter((x) => (x.type === 'fort' ? recouvre(traits, x) : remplie(x, points, traits))).length
  const complete = justes === exiges.length
  const nom = attendus.length > 0 ? 'Figure' : 'Points construits'
  const figure: Critere = {
    nom,
    etat: complete ? 'juste' : 'a-revoir',
    message: complete
      ? 'Tous les éléments du résultat sont exactement à leur place.'
      : `${justes === 0 ? 'Aucun élément' : `${justes} élément${justes > 1 ? 's' : ''}`} du résultat sur ${exiges.length} ${justes > 1 ? 'sont' : 'est'} exactement à sa place. Un point placé à l’œil ne compte pas.`,
    reperes: [],
  }
  if (attendus.length === 0) return [figure]
  if (!complete) {
    return [
      figure,
      {
        nom: 'Tracé final',
        etat: 'non-evalue',
        message: 'Le trait fort ne peut pas être jugé tant que la figure est incomplète.',
        reperes: [],
      },
    ]
  }
  const manque = attendus.filter((x) => !recouvre(forts(traits), x)).length
  const trop = enTrop(derniere, traits)
  const message =
    manque > 0
      ? `Une partie du résultat n’est pas repassée en trait fort (${manque} trait${manque > 1 ? 's' : ''}).`
      : trop.length > 0
        ? 'Un trait fort dépasse ou ne fait pas partie du résultat.'
        : 'Le résultat est repassé en trait fort, sans dépassement.'
  return [
    figure,
    { nom: 'Tracé final', etat: manque + trop.length > 0 ? 'a-revoir' : 'juste', message, reperes: surTraits(trop) },
  ]
}
