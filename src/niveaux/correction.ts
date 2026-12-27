import { calculer, controler, ecrireNombre, lireNombre, type Controle } from '../calcul/calcul'
import { diametreMoyen, erreursLongueur, longueurDeveloppee, type Virole } from '../calcul/virole'
import type { Etiquette, Repere } from '../dessin/Feuille'
import { distance, segment, type Point, type Trait } from '../geometrie/traits'
import {
  TOLERANCE,
  cibleDe,
  jugerContour,
  nommerCoins,
  pointsSurLigne,
  tousLesRectangles,
  verifierFermeture,
  verifierLongueur,
  verifierPerpendiculaires,
  type Depart,
  type Rectangle,
} from './developpeVirole'
import { droitesPlacees, type ExerciceDroite } from './droites'
import { creerMediatrice, droitesExactes } from './mediatrice'
import type { Etape, Resultat } from './types'

/**
 * Bilan d'examen par critère, sans note tant qu'aucun barème n'est défini (décision D26).
 * Un critère qu'une erreur précédente empêche de juger est « non évalué », pas « faux ».
 */
export interface Critere {
  nom: string
  etat: 'juste' | 'a-revoir' | 'non-evalue'
  message: string
  reperes: Repere[]
}

const juste = (nom: string, message: string): Critere => ({ nom, etat: 'juste', message, reperes: [] })
const aRevoir = (nom: string, message: string, reperes: Repere[] = []): Critere => ({
  nom,
  etat: 'a-revoir',
  message,
  reperes,
})
const nonEvalue = (nom: string, message: string): Critere => ({ nom, etat: 'non-evalue', message, reperes: [] })
const selon = (nom: string, r: Resultat | Controle, message: string): Critere =>
  r.juste ? juste(nom, message) : aRevoir(nom, r.message, 'reperes' in r ? r.reperes : [])

// --- Virole droite --------------------------------------------------------------------

export function corrigerVirole(traits: readonly Trait[], v: Virole, depart: Depart, calcul: string): Critere[] {
  const cible = cibleDe(v)
  const r = figureRetenue(traits, v, depart)
  const reponse = corrigerCalcul(calcul, v)
  if (!r) {
    return [
      reponse,
      construire(traits, v, depart),
      nonEvalue('Cotes', 'Aucun rectangle construit n’a été reconnu : il n’y a rien à mesurer.'),
      nonEvalue('Contour', 'Le contour ne peut pas être jugé sans un rectangle construit.'),
    ]
  }

  const [longueur, hauteur] = [distance(r.a, r.b), distance(r.a, r.d)]
  const mesures = `Longueur ${mm(longueur)} pour ${mm(cible.longueur)} attendus, hauteur ${mm(hauteur)} pour ${mm(cible.hauteur)} attendus.`
  const longueurJuste = Math.abs(longueur - cible.longueur) <= TOLERANCE
  const hauteurJuste = Math.abs(hauteur - cible.hauteur) <= TOLERANCE
  const calculee = lireNombre(calcul) ?? calculer(calcul)
  const fidele = calculee !== null && Math.abs(calculee - longueur) <= TOLERANCE
  const connue = longueurJuste ? undefined : erreursLongueur(v).find((e) => Math.abs(e.valeur - longueur) <= TOLERANCE)
  const cause = longueurJuste
    ? undefined
    : fidele
      ? 'Votre report est fidèle à votre calcul : c’est le calcul qu’il faut revoir.'
      : connue?.message
  const cotes =
    longueurJuste && hauteurJuste
      ? juste('Cotes', mesures)
      : aRevoir('Cotes', [mesures, ...(cause ? [cause] : [])].join(' '), [
          ...(longueurJuste ? [] : [{ type: 'point' as const, point: r.b }]),
          ...(hauteurJuste ? [] : [{ type: 'point' as const, point: r.d }]),
        ])
  return [
    reponse,
    juste('Construction', 'Les coins viennent de vrais croisements et les angles sont droits.'),
    cotes,
    selon('Contour', jugerContour(traits, r).resultat, 'Les quatre côtés sont en trait fort, d’un coin à l’autre.'),
  ]
}

function corrigerCalcul(calcul: string, v: Virole): Critere {
  if (calcul.trim() === '') return aRevoir('Calcul', 'Vous n’avez pas écrit de calcul pour la longueur développée.')
  return selon('Calcul', controler(calcul, longueurDeveloppee(v), erreursLongueur(v)), 'La longueur développée est juste.')
}

/** Figure à juger : d'abord celle qui porte le contour en trait fort, puis la plus proche des cotes. */
function figureRetenue(traits: readonly Trait[], v: Virole, depart: Depart): Rectangle | undefined {
  const { longueur, hauteur } = cibleDe(v)
  const notes = tousLesRectangles(traits, depart).map((r) => ({
    r,
    faits: jugerContour(traits, r).faits,
    ecart: Math.abs(distance(r.a, r.b) - longueur) + Math.abs(distance(r.a, r.d) - hauteur),
  }))
  return notes.sort((x, y) => y.faits - x.faits || x.ecart - y.ecart)[0]?.r
}

/** Sans rectangle reconnu : ce qui manque, jugé sur la longueur que l'élève a lui-même reportée. */
function construire(traits: readonly Trait[], v: Virole, depart: Depart): Critere {
  const cible = cibleDe(v)
  const proche = pointsSurLigne(traits, depart)
    .map((p) => distance(depart.a, p))
    .sort((x, y) => Math.abs(x - cible.longueur) - Math.abs(y - cible.longueur))[0]
  const etapes: (() => Resultat)[] =
    proche === undefined
      ? [() => verifierLongueur(traits, v, depart)]
      : [verifierPerpendiculaires, verifierFermeture].map(
          (verifier) => () => verifier(traits, { ...cible, longueur: proche }, depart),
        )
  for (const etape of etapes) {
    const resultat = etape()
    if (!resultat.juste) return aRevoir('Construction', resultat.message, resultat.reperes)
  }
  return aRevoir('Construction', 'Le rectangle n’est pas reconnu, et je ne trouve pas la cause de l’erreur.')
}

/** Développé exact, du côté de la ligne choisi par l'élève (au-dessus par défaut). */
export function solutionVirole(traits: readonly Trait[], v: Virole, depart: Depart): Trait[] {
  const { longueur, hauteur } = cibleDe(v)
  const { a } = depart
  const r = figureRetenue(traits, v, depart)
  const sens = r && r.d.y > a.y ? 1 : -1
  const b = { x: a.x + longueur, y: a.y }
  const c = { x: b.x, y: b.y + sens * hauteur }
  const d = { x: a.x, y: a.y + sens * hauteur }
  return [segment(a, b), segment(b, c), segment(c, d), segment(d, a)]
}

/** Noms des coins de la figure jugée, car le bilan parle des côtés BC, CD ou DA. */
export function nomsVirole(traits: readonly Trait[], v: Virole, depart: Depart): Etiquette[] {
  const r = figureRetenue(traits, v, depart)
  return r ? nommerCoins(r.a, r.b, r) : []
}

export function calculVirole(v: Virole): string[] {
  return [
    `Ø moyen = ${v.diametreExterieur} − ${v.epaisseur} = ${diametreMoyen(v)} mm`,
    `Longueur développée = π × ${diametreMoyen(v)} = ${ecrireNombre(longueurDeveloppee(v), 1)} mm`,
    `Hauteur = ${v.hauteur} mm`,
  ]
}

const mm = (n: number) => `${ecrireNombre(n, 1)}\u00a0mm`

// --- Droites à construire -------------------------------------------------------------

/** Bilan commun : la construction, la place de la droite, puis son tracé en trait fort. */
function bilanDroite(
  traits: readonly Trait[],
  etapes: readonly Etape[],
  place: boolean,
  messages: { construction: string; position: string; trace: string },
): Critere[] {
  const constructions = etapes.slice(0, -1).map((e) => e.verifier(traits))
  const construction = constructions.find((r) => !r.juste) ?? { juste: true as const }
  const resultat = etapes.at(-1)!.verifier(traits)
  return [
    selon('Construction', construction, messages.construction),
    place
      ? juste('Position de la droite', messages.position)
      : !traits.some((t) => t.type === 'segment')
        ? aRevoir('Position de la droite', 'Aucune droite n’est tracée.')
        : construction.juste
          ? selon('Position de la droite', resultat, '')
          : nonEvalue('Position de la droite', 'Elle ne peut pas être jugée tant que la construction n’est pas complète.'),
    place
      ? selon('Tracé final', resultat, messages.trace)
      : nonEvalue('Tracé final', 'Il ne peut pas être jugé tant que la droite n’est pas bien placée.'),
  ]
}

export function corrigerMediatrice(traits: readonly Trait[], a: Point, b: Point): Critere[] {
  return bilanDroite(traits, creerMediatrice(a, b).etapes, droitesExactes(traits, a, b).exacts.length > 0, {
    construction: 'Deux points sont construits à égale distance de A et de B.',
    position: 'La droite passe exactement par la médiatrice.',
    trace: 'La médiatrice est en trait fort et traverse AB.',
  })
}

/** Droite à construire à partir d'un point donné. */
export function corrigerDroite(traits: readonly Trait[], exercice: ExerciceDroite): Critere[] {
  return bilanDroite(traits, exercice.etapes, exercice.recherche.cibles.some((c) => droitesPlacees(traits, c).length > 0), {
    construction: 'Un second point de la droite est construit exactement.',
    position: 'La droite est exactement à sa place.',
    trace: `La droite est en trait fort et passe par ${exercice.recherche.nomP}.`,
  })
}

export function solutionMediatrice(a: Point, b: Point): Trait[] {
  const [cx, cy] = [(a.x + b.x) / 2, (a.y + b.y) / 2]
  const k = 90 / distance(a, b)
  const [nx, ny] = [-(b.y - a.y) * k, (b.x - a.x) * k]
  return [segment({ x: cx - nx, y: cy - ny }, { x: cx + nx, y: cy + ny })]
}

// --- Temps ----------------------------------------------------------------------------

export function ecrireDuree(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)]
  return [...(h ? [`${h}\u00a0h`] : []), ...(h || m ? [`${m}\u00a0min`] : []), `${s % 60}\u00a0s`].join(' ')
}
