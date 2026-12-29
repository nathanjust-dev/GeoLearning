import { intersections } from '../geometrie/intersections'
import { bouts } from '../geometrie/prolonger'
import {
  EPSILON,
  TOUR,
  arc,
  confondus,
  courbe,
  distance,
  estSurTrait,
  normaliserAngle,
  segment,
  type Arc,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'
import type { Arbre, Ligne } from './arbre'
import { coteDe, estMarque } from './cotes'
import { droiteEntiere } from './croquis'
import { ecartTrait, petitTrait, pointSurRegle } from './gestes'

/**
 * Les traits suivent leurs appuis (décision D128). Au moment du tracé, on note sur quoi l'élève s'est
 * appuyé : un point donné, un croisement, un centre, un trait. Quand une cote change, chaque trait se
 * replace sur les mêmes appuis, dans l'ordre de l'arbre. Rien de nouveau n'est tracé à sa place.
 */

/** Trait qui sert d'appui : une donnée par son rang, ou une ligne de l'arbre (ou sa marque de bout). */
type Qui = { donnee: number } | { ligne: number; marque?: boolean }

type Ancre =
  /** Point donné, ou placé à l'œil (`libre`) : il ne bouge jamais. */
  | { sorte: 'fixe'; libre?: boolean }
  | { sorte: 'centre'; de: number }
  | { sorte: 'point'; de: number }
  /** `cote` : de quel côté se trouve le croisement, quand deux sont possibles. */
  | { sorte: 'croisement'; u: Qui; v: Qui; cote: number }
  /** Sur un trait : angle sur un cercle, distance au départ sur un trait droit. */
  | { sorte: 'sur'; de: Qui; k: number }
  /** À angle droit d'un trait, d'un côté ou de l'autre. */
  | { sorte: 'equerre'; de: Qui; sens: number }

/** Un appui et sa dernière position connue. */
export interface Appui {
  ancre: Ancre
  pos: Point
}

/** Ouverture prise entre deux points, puis reportée. */
export type Ecart = readonly [Appui, Appui]

export type Suivi =
  | {
      type: 'droit'
      de: Appui
      vers: Appui
      longueur?: boolean
      ecart?: Ecart
      cadre?: readonly [number, number]
    }
  /** Sans `par` ni `ecart`, le rayon a été tapé, imposé ou pris à l'œil : il ne change pas tout seul. */
  | { type: 'rond'; centre: Appui; par?: Appui; ecart?: Ecart; bouts?: readonly Appui[] }
  | { type: 'points'; points: readonly Appui[] }

export const estLibre = ({ ancre }: Appui) => ancre.sorte === 'fixe' && !!ancre.libre

// --- Au moment du tracé : trouver l'appui ----------------------------------------------------------

const sansFin = (t: Trait): Trait => {
  if (t.type === 'arc') return { ...t, debut: 0, etendue: TOUR }
  if (t.type === 'courbe') return t
  const n = distance(t.a, t.b)
  return segment(pointSurRegle(-3000, t.a, t.b), pointSurRegle(n + 3000, t.a, t.b))
}

/** Trait complet de la ligne, sans ses marques. */
const corpsDe = (l: Ligne): Trait | undefined => l.entier ?? l.morceaux[0]
const marqueDe = (l: Ligne): Trait | undefined => {
  const corps = corpsDe(l)
  return corps?.type === 'segment' ? l.morceaux.find((m) => m !== corps && estMarque(m, corps)) : undefined
}

const direction = (t: Trait, p: Point): Point => {
  if (t.type === 'arc') return { x: -(p.y - t.centre.y) / t.rayon, y: (p.x - t.centre.x) / t.rayon }
  const { a, b } = t as Segment
  const n = distance(a, b)
  return { x: (b.x - a.x) / n, y: (b.y - a.y) / n }
}
const vectoriel = (u: Point, v: Point) => u.x * v.y - u.y * v.x
const scalaire = (u: Point, v: Point) => u.x * v.x + u.y * v.y
const moins = (p: Point, q: Point): Point => ({ x: p.x - q.x, y: p.y - q.y })
const plus = (p: Point, k: number, u: Point): Point => ({ x: p.x + k * u.x, y: p.y + k * u.y })
const signe = (x: number) => (Math.abs(x) <= 1e-4 ? 0 : Math.sign(x))

/** De quel côté se trouve le croisement p : avant ou après le milieu de la corde, à gauche ou à droite. */
function coteCroisement(u: Trait, v: Trait, p: Point): number {
  if (u.type === 'arc' && v.type === 'arc') {
    return signe(vectoriel(moins(v.centre, u.centre), moins(p, u.centre)) / (distance(u.centre, v.centre) || 1))
  }
  const [d, c] = u.type === 'arc' ? [v, u] : [u, v]
  return c.type === 'arc' && d.type === 'segment' ? signe(scalaire(moins(p, c.centre), direction(d, p))) : 0
}

/** Croisement de deux traits prolongés, du côté voulu. À défaut de côté, le plus proche de p. */
function croiser(u: Trait, v: Trait, cote: number, p: Point): Point | null {
  const [s, t] = [sansFin(u), sansFin(v)]
  const points = intersections(s, t)
  const bon = points.length > 1 && cote ? points.find((q) => coteCroisement(u, v, q) === cote) : undefined
  return bon ?? points.reduce<Point | null>((m, q) => (m && distance(m, p) <= distance(q, p) ? m : q), null)
}

/** Point de départ des distances le long d'un trait : il ne change pas quand on ajuste ses bouts. */
const origine = (l: Ligne | undefined, t: Segment) => (l?.suivi?.type === 'droit' ? l.suivi.de.pos : t.a)

/** Appui situé en p, parmi les données et les traits déjà tracés. */
export function appuyer(a: Arbre, p: Point, fixes: readonly Trait[], donnes: readonly Point[]): Appui {
  const rendre = (ancre: Ancre): Appui => ({ ancre, pos: p })
  if (donnes.some((q) => confondus(p, q))) return rendre({ sorte: 'fixe' })
  if (fixes.some((t) => t.type === 'arc' && confondus(t.centre, p))) return rendre({ sorte: 'fixe' })
  const actives = a.lignes.slice(0, a.reprise)
  const passe = (t: Trait) => t.type !== 'courbe' && estSurTrait(p, t)
  const supports = [
    ...fixes
      .map((t, donnee) => ({ t, qui: { donnee } as Qui, ligne: undefined as Ligne | undefined }))
      .filter((s) => passe(s.t)),
    ...actives.flatMap((ligne) => {
      const [corps, marque] = [corpsDe(ligne), marqueDe(ligne)]
      const morceaux = ligne.entier ? [ligne.entier] : ligne.morceaux.filter((m) => m !== marque)
      return [
        ...(corps && morceaux.some(passe) ? [{ t: corps, qui: { ligne: ligne.numero } as Qui, ligne }] : []),
        ...(marque && passe(marque) ? [{ t: marque, qui: { ligne: ligne.numero, marque: true } as Qui, ligne }] : []),
      ]
    }),
  ]
  const centre = actives.find((l) => {
    const t = corpsDe(l)
    return t?.type === 'arc' && confondus(t.centre, p)
  })
  if (centre) return rendre({ sorte: 'centre', de: centre.numero })
  // Les premiers traits qui se croisent franchement en p. Deux traits qui se frôlent situent mal un point.
  let meilleur: { u: (typeof supports)[number]; v: (typeof supports)[number]; franc: number } | null = null
  for (const [i, u] of supports.entries()) {
    for (const v of supports.slice(i + 1)) {
      const franc = Math.min(0.1, Math.abs(vectoriel(direction(u.t, p), direction(v.t, p))))
      const existe = franc > 1e-4 || intersections(sansFin(u.t), sansFin(v.t)).some((q) => distance(p, q) <= 1e-4)
      if (existe && (!meilleur || franc > meilleur.franc)) meilleur = { u, v, franc }
    }
  }
  if (meilleur) {
    const { u, v } = meilleur
    if ('donnee' in u.qui && 'donnee' in v.qui) return rendre({ sorte: 'fixe' })
    return rendre({ sorte: 'croisement', u: u.qui, v: v.qui, cote: coteCroisement(u.t, v.t, p) })
  }
  const point = actives.find((l) => l.point && confondus(l.point, p))
  if (point) return rendre({ sorte: 'point', de: point.numero })
  const [seul] = supports
  if (!seul) return rendre({ sorte: 'fixe', libre: true })
  if ('donnee' in seul.qui) return rendre({ sorte: 'fixe' })
  const { t } = seul
  const k =
    t.type === 'arc'
      ? Math.atan2(p.y - t.centre.y, p.x - t.centre.x)
      : scalaire(moins(p, origine(seul.ligne, t as Segment)), direction(t, p))
  return rendre({ sorte: 'sur', de: seul.qui, k })
}

/** Direction d'un trait d'équerre : elle suit son trait de référence. */
export function appuyerEquerre(a: Arbre, de: Point, vers: Point, base: Segment, fixes: readonly Trait[]): Appui {
  const memeDroite = (t: Trait | undefined): t is Segment =>
    t?.type === 'segment' && [base.a, base.b].every((p) => distanceA(t, p) <= 1e-4)
  const ligne = a.lignes.slice(0, a.reprise).find((l) => memeDroite(corpsDe(l)))
  if (fixes.some(memeDroite) || !ligne) return { ancre: { sorte: 'fixe', libre: true }, pos: vers }
  const sens = Math.sign(vectoriel(direction(corpsDe(ligne)!, de), moins(vers, de)))
  return { ancre: { sorte: 'equerre', de: { ligne: ligne.numero }, sens }, pos: vers }
}
const distanceA = (t: Segment, p: Point) => Math.abs(vectoriel(direction(t, p), moins(p, t.a)))

/** La cote de la ligne vient d'être choisie par l'élève : elle ne dépend plus de ses appuis. */
export function imposerCote(l: Ligne): Ligne {
  if (l.suivi?.type === 'rond') return { ...l, suivi: { ...l.suivi, par: undefined, ecart: undefined } }
  if (l.suivi?.type === 'droit') return { ...l, suivi: { ...l.suivi, longueur: true, ecart: undefined } }
  return l
}

// --- Quand une cote change : replacer les traits ----------------------------------------------------

/** Demi-longueur (mm) d'un petit morceau gardé autour d'un croisement. */
export const DEMI = 6
/** Dépassement (mm) d'un trait rallongé pour garder un croisement qui sert d'appui. */
const DEPASSE = 4

export const angleDe = (centre: Point, p: Point) => Math.atan2(p.y - centre.y, p.x - centre.x)
const surCercle = (t: Arc, angle: number): Point => ({
  x: t.centre.x + t.rayon * Math.cos(angle),
  y: t.centre.y + t.rayon * Math.sin(angle),
})

/** Morceau du trait autour de p, sans dépasser ses bouts. */
export function autour(t: Trait, p: Point): Trait {
  if (t.type === 'segment') {
    const n = distance(t.a, t.b)
    const k = distance(t.a, p)
    return segment(
      pointSurRegle(Math.max(0, k - DEMI), t.a, t.b),
      pointSurRegle(Math.min(n, k + DEMI), t.a, t.b),
      t.crayon,
    )
  }
  if (t.type === 'courbe') return t
  const demi = Math.min(0.35, DEMI / t.rayon)
  if (t.etendue >= TOUR) return arc(t.centre, t.rayon, angleDe(t.centre, p) - demi, 2 * demi, t.crayon)
  const ecart = normaliserAngle(angleDe(t.centre, p) - t.debut)
  const k = ecart > (t.etendue + TOUR) / 2 ? 0 : ecart
  const [debut, fin] = [Math.max(0, k - demi), Math.min(t.etendue, k + demi)]
  return arc(t.centre, t.rayon, t.debut + debut, fin - debut, t.crayon)
}

/** Arc assez court pour n'être qu'un coup de compas, et non une partie de la figure. */
const estCoup = (t: Trait | undefined): t is Arc => t?.type === 'arc' && t.etendue <= 1

/** Ancien et nouveau repère d'un trait droit : son départ, et le point visé. */
interface Repere {
  p0: Point
  q0: Point
  p1: Point
  q1: Point
}

/** Place d'un point du trait dans son nouveau repère, à la même distance de l'appui le plus proche. */
function placer({ p0, q0, p1, q1 }: Repere, x: Point): Point {
  const [n0, n1] = [distance(p0, q0), distance(p1, q1)]
  const k = scalaire(moins(x, p0), moins(q0, p0)) / n0
  const u = { x: (q1.x - p1.x) / n1, y: (q1.y - p1.y) / n1 }
  return Math.abs(k) <= Math.abs(k - n0) ? plus(p1, k, u) : plus(q1, k - n0, u)
}

interface Etat {
  /** Ligne avec ses nouveaux appuis. Ses morceaux sont replacés dans un second temps. */
  ligne: Ligne
  corps?: Trait
  marque?: Trait
  repere?: Repere
  /** La longueur est imposée : les bouts ne cherchent plus de croisement. */
  impose?: boolean
  bouge: boolean
}

export function recalculer(
  avant: readonly Ligne[],
  apres: readonly Ligne[],
  fixes: readonly Trait[],
): readonly Ligne[] {
  const etats: Etat[] = []
  const lire = (numero: number) => etats.find((e) => e.ligne.numero === numero)
  const traitDe = (q: Qui): Trait | undefined => {
    if ('donnee' in q) return fixes[q.donnee]
    const e = lire(q.ligne)
    return q.marque ? e?.marque : e?.corps
  }

  /** Nouvelle position d'un appui. `null` s'il n'existe plus, par exemple deux cercles qui ne se coupent plus. */
  function situer({ ancre, pos }: Appui, depart?: Point): Point | null {
    if (ancre.sorte === 'fixe') return pos
    if (ancre.sorte === 'centre') {
      const t = lire(ancre.de)?.corps
      return t?.type === 'arc' ? t.centre : pos
    }
    if (ancre.sorte === 'point') return lire(ancre.de)?.ligne.point ?? pos
    if (ancre.sorte === 'croisement') {
      const [u, v] = [traitDe(ancre.u), traitDe(ancre.v)]
      // Un appui effacé ne bloque rien : le point reste où il était.
      return u && v ? croiser(u, v, ancre.cote, pos) : pos
    }
    const t = traitDe(ancre.de)
    if (!t) return pos
    if (ancre.sorte === 'sur') {
      if (t.type === 'arc') return surCercle(t, ancre.k)
      const l = 'ligne' in ancre.de ? lire(ancre.de.ligne)?.ligne : undefined
      return plus(origine(l, t as Segment), ancre.k, direction(t, pos))
    }
    const u = direction(t, pos)
    return depart ? plus(depart, 1, { x: -u.y * ancre.sens, y: u.x * ancre.sens }) : pos
  }

  // 1. Dans l'ordre de l'arbre : le centre et le rayon des cercles, la direction des traits droits.
  for (const [i, l] of apres.entries()) {
    // Une cote liée suit la première ligne de son groupe.
    const chef = l.lien === undefined ? undefined : etats.find((e) => e.ligne.lien === l.lien)
    const cote = chef && coteDuCorps(chef.corps)
    etats.push(avancer(avant[i]!, l, cote, situer))
  }

  // 2. Les bouts et les petits morceaux, qui peuvent s'arrêter sur un trait plus récent.
  const supportsAvant = (l: Ligne): Trait[] => {
    const [marque, corps] = [marqueDe(l), corpsDe(l)]
    const morceaux = l.entier ? [l.entier] : l.morceaux.filter((m) => m !== marque)
    return [...morceaux.map((m) => (estCoup(m) ? sansFin(m) : m)), ...(marque && corps ? [marque] : [])]
  }
  /** Nouvelle place du croisement situé en p sur la ligne i, ou `null` si p n'est pas un croisement. */
  function deplacer(i: number, p: Point): Point | null {
    const moi = etats[i]!
    const [moiAvant, moiApres] = [corpsDe(avant[i]!), moi.corps]
    if (!moiAvant || !moiApres) return null
    const autres = [
      ...fixes.map((t) => ({ t0: t, t1: t as Trait | undefined, bouge: false })),
      ...avant.flatMap((l, j) => {
        if (j === i) return []
        const marque = marqueDe(l)
        return supportsAvant(l).map((t0) => ({
          t0,
          t1: t0 === marque ? etats[j]!.marque : etats[j]!.corps,
          bouge: etats[j]!.bouge,
        }))
      }),
    ]
      .filter(({ t0, t1 }) => t0.type !== 'courbe' && t1 && ecartTrait(p, t0) <= 1e-4)
      .sort((x, y) => Number(y.bouge) - Number(x.bouge))
    if (autres.length > 0 && !moi.bouge && !autres[0]!.bouge) return p
    for (const { t0, t1 } of autres) {
      // Deux traits posés l'un sur l'autre ne se croisent pas.
      if (!intersections(sansFin(moiAvant), sansFin(t0)).some((q) => distance(p, q) <= 1e-3)) continue
      const q = croiser(moiApres, t1!, coteCroisement(moiAvant, t0, p), p)
      if (q) return q
    }
    return null
  }

  const croisementsDe = (i: number, t: Trait) =>
    [...fixes, ...avant.flatMap((l, j) => (j === i ? [] : supportsAvant(l)))].flatMap((u) => intersections(t, u))

  /** Croisements qui servent d'appui à une ligne : les traits doivent continuer à s'y rencontrer. */
  const utiles = etats.flatMap(({ ligne: { suivi, perdu } }) =>
    perdu ? [] : appuisDe(suivi).flatMap(({ ancre, pos }) => (ancre.sorte === 'croisement' ? [{ ancre, pos }] : [])),
  )
  const utilesA = (numero: number) =>
    utiles
      .filter(({ ancre }) => [ancre.u, ancre.v].some((q) => 'ligne' in q && q.ligne === numero && !q.marque))
      .map(({ pos }) => pos)

  return etats.map((etat, i) => {
    const l0 = avant[i]!
    let l = etat.ligne
    if (l.point || l.perdu || !etat.corps || etat.corps.type === 'courbe') return finir(apres[i]!, l)
    const refaire = (m: Trait) =>
      etat.corps!.type === 'arc'
        ? replacerArc(
            m as Arc,
            etat.corps as Arc,
            l.suivi,
            l0,
            (p) => deplacer(i, p),
            (coup) => croisementsDe(i, coup),
          )
        : replacerSegment(m as Segment, etat, l0, (p) => deplacer(i, p))
    const marque0 = marqueDe(l0)
    const marque = etat.marque ? [etat.marque] : []
    if (l0.entier) {
      const entier = rallonger([refaire(l0.entier)], l, utilesA(l.numero))[0]!
      const marques = (l0.marques ?? [])
        .map(
          (p) =>
            deplacer(i, p) ??
            (etat.repere ? placer(etat.repere, p) : surCercle(entier as Arc, angleDe((l0.entier as Arc).centre, p))),
        )
        .filter((p) => ecartTrait(p, entier) <= 1e-4)
      const gardees = marques.length > 0 ? marques : [bouts(entier)[1]]
      l = { ...l, entier, marques: gardees, morceaux: [...gardees.map((p) => autour(entier, p)), ...marque] }
    } else {
      const morceaux = l0.morceaux.filter((m) => m !== marque0).map(refaire)
      l = { ...l, morceaux: [...rallonger(morceaux, l, utilesA(l.numero)), ...marque] }
    }
    return finir(apres[i]!, l)
  })
}

const coteDuCorps = (t: Trait | undefined) =>
  t?.type === 'arc' ? t.rayon : t?.type === 'segment' ? distance(t.a, t.b) : undefined

function appuisDe(s: Suivi | undefined): readonly Appui[] {
  if (!s) return []
  if (s.type === 'points') return s.points
  const ecart = s.ecart ?? []
  return s.type === 'droit'
    ? [s.de, s.vers, ...ecart]
    : [s.centre, ...(s.par ? [s.par] : []), ...ecart, ...(s.bouts ?? [])]
}

const memeTrait = (t: Trait | undefined, u: Trait | undefined): boolean => {
  if (!t || !u || t.type !== u.type) return t === u
  const proches = (p: Point, q: Point) => distance(p, q) <= 1e-9
  if (t.type === 'arc' && u.type === 'arc') {
    const memes = Math.abs(t.debut - u.debut) <= 1e-11 && Math.abs(t.etendue - u.etendue) <= 1e-11
    return proches(t.centre, u.centre) && Math.abs(t.rayon - u.rayon) <= 1e-9 && memes
  }
  if (t.type === 'courbe' && u.type === 'courbe') return t.points.every((p, i) => proches(p, u.points[i]!))
  return bouts(t).every((p, i) => proches(p, bouts(u)[i]!))
}

/** Une ligne qui n'a pas bougé reste la même, sans l'arrondi des calculs. */
function finir(l: Ligne, nouvelle: Ligne): Ligne {
  const pareils =
    l.morceaux.length === nouvelle.morceaux.length && l.morceaux.every((t, i) => memeTrait(t, nouvelle.morceaux[i]))
  const memePoint =
    l.point === nouvelle.point || (!!l.point && !!nouvelle.point && distance(l.point, nouvelle.point) <= 1e-9)
  const [avant, apres] = [appuisDe(l.suivi), appuisDe(nouvelle.suivi)]
  const memesAppuis = avant.length === apres.length && avant.every((a, i) => distance(a.pos, apres[i]!.pos) <= 1e-9)
  return pareils && memesAppuis && memePoint && memeTrait(l.entier, nouvelle.entier) && !l.perdu === !nouvelle.perdu
    ? l
    : nouvelle
}

type Situer = (a: Appui, depart?: Point) => Point | null

/** Première étape : où va la ligne, et avec quelle cote. */
function avancer(l0: Ligne, l: Ligne, coteLiee: number | undefined, situer: Situer): Etat {
  const corps0 = corpsDe(l0)
  const { perdu: _, ...sansPerte } = l
  /** Un appui a disparu : la ligne reste où elle est, et l'arbre le signale. */
  const perdre = (): Etat => ({
    ligne: { ...l, perdu: true },
    corps: corpsDe(l),
    marque: marqueDe(l),
    bouge: !memeTrait(corps0, corpsDe(l)),
    ...(corps0?.type === 'segment' && { repere: { p0: corps0.a, q0: corps0.b, p1: corps0.a, q1: corps0.b } }),
  })
  const { suivi } = l
  const suivre = (a: Appui, depart?: Point): Appui | null => {
    const pos = situer(a, depart)
    return pos && { ...a, pos }
  }

  const ecart = suivi && suivi.type !== 'points' ? suivi.ecart?.map((a) => suivre(a)) : undefined
  if (ecart?.some((a) => !a)) return perdre()
  const pris = ecart as Ecart | undefined
  const reportee = pris && distance(pris[0].pos, pris[1].pos)

  if (suivi?.type === 'points') {
    const points = suivi.points.map((a) => suivre(a))
    if (points.some((a) => !a)) return perdre()
    const places = (points as Appui[]).map((a) => a.pos)
    const ligne: Ligne = { ...sansPerte, suivi: { ...suivi, points: points as Appui[] } }
    if (l.point) return { ligne: { ...ligne, point: places[0]! }, bouge: false }
    if (corps0?.type !== 'courbe' || corps0.points.length !== places.length)
      return { ligne: l, corps: corps0, bouge: false }
    const nouvelle = courbe(places, corps0.crayon)
    return { ligne: { ...ligne, morceaux: [nouvelle] }, corps: nouvelle, bouge: false }
  }

  if (corps0?.type === 'arc') {
    const rond = suivi?.type === 'rond' ? suivi : null
    const corps = corpsDe(l) as Arc
    const centre = rond ? suivre(rond.centre) : null
    const par = rond?.par && suivre(rond.par)
    const bouts = rond?.bouts?.map((a) => suivre(a))
    if (rond && (!centre || par === null || bouts?.some((a) => !a))) return perdre()
    const c = centre?.pos ?? corps.centre
    const rayon = coteLiee ?? reportee ?? (par ? distance(c, par.pos) : corps.rayon)
    if (!(rayon > 1e-3)) return perdre()
    const nouveau: Arc = { ...corps0, centre: c, rayon }
    return {
      ligne: rond
        ? {
            ...sansPerte,
            suivi: {
              ...rond,
              centre: centre!,
              par: par || undefined,
              ecart: pris,
              bouts: bouts as Appui[] | undefined,
            },
          }
        : l,
      corps: nouveau,
      bouge: !memeTrait(corps0, nouveau),
    }
  }

  if (corps0?.type === 'segment') {
    const droit = suivi?.type === 'droit' ? suivi : null
    const [p0, q0] = droit ? [droit.de.pos, droit.vers.pos] : [corps0.a, corps0.b]
    const de = droit && suivre(droit.de)
    let vers = droit && de && suivre(droit.vers, de.pos)
    if (droit && (!de || !vers)) return perdre()
    // Direction libre ou d'équerre : le trait se déplace sans changer de longueur.
    if (droit && de && vers) {
      const n = distance(p0, q0)
      if (vers.ancre.sorte === 'equerre') vers = { ...vers, pos: pointSurRegle(n, de.pos, vers.pos) }
      else if (estLibre(vers) && !estLibre(droit.de)) vers = { ...vers, pos: plus(de.pos, 1, moins(q0, p0)) }
    }
    const repere: Repere = { p0, q0, p1: de?.pos ?? p0, q1: vers?.pos ?? q0 }
    if (distance(repere.p1, repere.q1) <= 1e-3) return perdre()
    const longueur = coteLiee ?? reportee ?? coteDe(l)?.mm
    const changee = longueur !== undefined && Math.abs(longueur - (coteDe(l0)?.mm ?? longueur)) > 1e-9
    const impose = longueur !== undefined && (!!droit?.longueur || coteLiee !== undefined || changee)
    const a = placer(repere, corps0.a)
    const b = impose
      ? pointSurRegle(longueur, a, plus(a, 1, moins(placer(repere, corps0.b), placer(repere, corps0.a))))
      : placer(repere, corps0.b)
    if (distance(a, b) <= 1e-3) return perdre()
    const nouveau = segment(a, b, corps0.crayon)
    const marque0 = marqueDe(l0) as Segment | undefined
    const milieu = marque0 && { x: (marque0.a.x + marque0.b.x) / 2, y: (marque0.a.y + marque0.b.y) / 2 }
    const marque = impose ? petitTrait(b, a, b, 8, 'fin') : milieu && petitTrait(placer(repere, milieu), a, b, 8, 'fin')
    return {
      ligne: droit
        ? { ...sansPerte, suivi: { ...droit, de: de!, vers: vers!, longueur: impose || undefined, ecart: pris } }
        : l,
      corps: nouveau,
      marque,
      impose,
      repere: impose && !droit ? { p0: corps0.a, q0: corps0.b, p1: a, q1: b } : repere,
      bouge: !memeTrait(corps0, nouveau),
    }
  }
  return { ligne: l, corps: corps0, bouge: false }
}

/** Second temps, trait droit : chaque bout reste sur son appui, sur son croisement, ou à sa distance. */
function replacerSegment(m: Segment, etat: Etat, l0: Ligne, deplacer: (p: Point) => Point | null): Trait {
  const { repere, ligne } = etat
  const corps = etat.corps as Segment
  const suivi = ligne.suivi?.type === 'droit' ? ligne.suivi : undefined
  if (!repere || (etat.impose && memeTrait(m, corpsDe(l0)))) return corps
  let feuille: Segment | undefined
  if (suivi?.cadre) feuille = droiteEntiere(repere.p1, repere.q1, m.crayon, ...suivi.cadre)
  const surBord = (p: Point) =>
    !!suivi?.cadre && [p.x, p.y].some((v, i) => v <= EPSILON || v >= suivi.cadre![i]! - EPSILON)
  const bout = (p: Point, i: 0 | 1): Point => {
    if (confondus(p, repere.p0)) return repere.p1
    if (confondus(p, repere.q0)) return repere.q1
    // Une droite entière va toujours d'un bord à l'autre de la feuille.
    if (feuille && surBord(p)) return i ? feuille.b : feuille.a
    return deplacer(p) ?? placer(repere, p)
  }
  const [a, b] = [bout(m.a, 0), bout(m.b, 1)]
  return distance(a, b) > 1e-3 ? segment(a, b, m.crayon) : m
}

/** Second temps, arc : mêmes règles, avec des angles. */
function replacerArc(
  m: Arc,
  corps: Arc,
  suivi: Suivi | undefined,
  l0: Ligne,
  deplacer: (p: Point) => Point | null,
  croisements: (m: Arc) => Point[],
): Trait {
  const nouveau = { ...m, centre: corps.centre, rayon: corps.rayon }
  if (m.etendue >= TOUR - 1e-9) return nouveau
  const [p, q] = bouts(m)
  const s0 = l0.suivi?.type === 'rond' ? l0.suivi : undefined
  const s1 = suivi?.type === 'rond' ? suivi : undefined
  const appuye = (x: Point): number | null => {
    const i = s0?.bouts?.findIndex((a) => confondus(a.pos, x)) ?? -1
    const pos = i >= 0 ? s1?.bouts?.[i]?.pos : undefined
    return pos ? angleDe(corps.centre, pos) : null
  }
  const [debut, fin] = [appuye(p), appuye(q)]
  if (debut === null && fin === null && estCoup(m) && l0.morceaux.length === 1) {
    // Un coup de compas suit le croisement qu'il traverse, le plus proche de son milieu.
    const milieu = surCercle(m, m.debut + m.etendue / 2)
    const [croisement] = croisements(m).sort((x, y) => distance(x, milieu) - distance(y, milieu))
    const place = croisement && deplacer(croisement)
    if (!place) return nouveau
    const tourne = angleDe(corps.centre, place) - angleDe(m.centre, croisement)
    return arc(corps.centre, corps.rayon, m.debut + tourne, m.etendue, m.crayon)
  }
  const angle = (x: Point, sur: number | null, ancien: number) => {
    if (sur !== null) return sur
    const place = l0.morceaux.length > 1 || !estCoup(m) ? deplacer(x) : null
    return place ? angleDe(corps.centre, place) : ancien
  }
  // Un seul bout appuyé, l'autre à l'œil : l'arc garde son étendue.
  const [d, f] = [angle(p, debut, NaN), angle(q, fin, NaN)]
  if (Number.isNaN(d) && Number.isNaN(f)) return nouveau
  if (Number.isNaN(f)) return arc(corps.centre, corps.rayon, d, m.etendue, m.crayon)
  if (Number.isNaN(d)) return arc(corps.centre, corps.rayon, f - m.etendue, m.etendue, m.crayon)
  const etendue = normaliserAngle(f - d)
  return arc(corps.centre, corps.rayon, d, etendue > 1e-9 ? etendue : m.etendue, m.crayon)
}

/** Rallonge un trait qui n'atteint plus un croisement dont dépend un autre trait. */
function rallonger(morceaux: Trait[], l: Ligne, points: readonly Point[]): Trait[] {
  if (l.suivi?.type === 'droit' && l.suivi.longueur) return morceaux
  return points.reduce((ms, p) => {
    if (ms.some((m) => estSurTrait(p, m))) return ms
    const [proche] = ms
      .filter((m) => ecartTrait(p, sansFin(m)) <= 1e-4)
      .sort((x, y) => ecartTrait(p, x) - ecartTrait(p, y))
    return proche ? ms.map((m) => (m === proche ? jusqua(m, p) : m)) : ms
  }, morceaux)
}

function jusqua(m: Trait, p: Point): Trait {
  if (m.type === 'courbe') return m
  const [a, b] = bouts(m)
  const parLaFin = distance(p, b) <= distance(p, a)
  if (m.type === 'segment') {
    const [de, vers] = parLaFin ? [a, p] : [b, p]
    const loin = pointSurRegle(distance(de, vers) + DEPASSE, de, vers)
    return parLaFin ? segment(a, loin, m.crayon) : segment(loin, b, m.crayon)
  }
  const plusLoin = (angle: number) => m.etendue + normaliserAngle(angle) + DEPASSE / m.rayon
  return parLaFin
    ? arc(m.centre, m.rayon, m.debut, plusLoin(angleDe(m.centre, p) - m.debut - m.etendue), m.crayon)
    : arc(
        m.centre,
        m.rayon,
        angleDe(m.centre, p) - DEPASSE / m.rayon,
        plusLoin(m.debut - angleDe(m.centre, p)),
        m.crayon,
      )
}
