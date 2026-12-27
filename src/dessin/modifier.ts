import { intersections, toutesIntersections } from '../geometrie/intersections'
import {
  TOUR,
  arc,
  distance,
  estSurTrait,
  normaliserAngle,
  segment,
  type Arc,
  type Point,
  type Trait,
} from '../geometrie/traits'
import { construire, lignesVisibles, type Arbre, type Ligne } from './arbre'
import { coteDe, marquesDeBout, mettreACote, nettoyerLiens } from './cotes'
import { accrocher, ecartTrait, pointSurRegle } from './gestes'

/** Changer une cote, lier des cotes, et ne garder d'un trait que ses croisements (décisions D122 à D124). */

const ligneDe = (a: Arbre, numero: number) => a.lignes.find((l) => l.numero === numero)
/** Traits complets de la ligne, même si elle n'en montre que des morceaux. */
const supports = (l: Ligne): readonly Trait[] => (l.entier ? [l.entier] : l.morceaux)

// --- Cotes ------------------------------------------------------------------------------------

/** Donne sa cote à une ligne, et la même à toutes celles qui lui sont liées. */
export function coter(a: Arbre, numero: number, mm: number, fixes: readonly Trait[]): Arbre {
  const visee = ligneDe(a, numero)
  const avant = visee && coteDe(visee)
  if (!avant || !(mm > 1e-3)) return a
  const groupe = a.lignes.filter((l) => l === visee || (visee.lien !== undefined && l.lien === visee.lien))
  const aChanger = groupe.filter((l) => Math.abs(coteDe(l)!.mm - mm) > 1e-9)
  if (aChanger.length === 0) return a
  const lignes = a.lignes.map((l) => (aChanger.includes(l) ? mettreACote(l, mm) : l))
  return construire(a, suivreCroisements(a.lignes, lignes, fixes))
}

/** La seconde ligne prend la cote de la première, et la garde ensuite. */
export function lier(a: Arbre, premiere: number, seconde: number, fixes: readonly Trait[]): Arbre {
  const [p, s] = [ligneDe(a, premiere), ligneDe(a, seconde)]
  const cote = p && coteDe(p)
  if (!cote || !s || p === s || !coteDe(s) || (p.lien !== undefined && p.lien === s.lien)) return a
  const lien = p.lien ?? Math.max(0, ...a.lignes.map((l) => l.lien ?? 0)) + 1
  // La seconde change seule de cote : elle quitte d'abord son ancien groupe.
  const libre = { ...a, lignes: a.lignes.map((l) => (l === s ? { ...l, lien: undefined } : l)) }
  const egale = coter(libre, seconde, cote.mm, fixes)
  const liees = egale.lignes.map((l) => (l.numero === premiere || l.numero === seconde ? { ...l, lien } : l))
  return { ...egale, lignes: nettoyerLiens(liees) }
}

/** La ligne garde sa cote, mais ne suit plus les autres. */
export const delier = (a: Arbre, numero: number): Arbre => ({
  ...a,
  lignes: nettoyerLiens(a.lignes.map((l) => (l.numero === numero ? { ...l, lien: undefined } : l))),
})

// --- Petits morceaux aux croisements ------------------------------------------------------------

/** Demi-longueur (mm) d'un petit morceau gardé autour d'un croisement. */
const DEMI = 6

const angleDe = (t: Arc, p: Point) => Math.atan2(p.y - t.centre.y, p.x - t.centre.x)

/** Morceau du trait autour de p, sans dépasser ses bouts. */
function autour(t: Trait, p: Point): Trait {
  if (t.type === 'segment') {
    const n = distance(t.a, t.b)
    const k = distance(t.a, p)
    const [debut, fin] = [Math.max(0, k - DEMI), Math.min(n, k + DEMI)]
    return segment(pointSurRegle(debut, t.a, t.b), pointSurRegle(fin, t.a, t.b), t.crayon)
  }
  if (t.type === 'courbe') return t
  const demi = Math.min(0.35, DEMI / t.rayon)
  if (t.etendue >= TOUR) return arc(t.centre, t.rayon, angleDe(t, p) - demi, 2 * demi, t.crayon)
  const ecart = normaliserAngle(angleDe(t, p) - t.debut)
  const k = ecart > (t.etendue + TOUR) / 2 ? 0 : ecart
  const [debut, fin] = [Math.max(0, k - demi), Math.min(t.etendue, k + demi)]
  return arc(t.centre, t.rayon, t.debut + debut, fin - debut, t.crayon)
}

const redessiner = (l: Ligne): Ligne =>
  l.entier && l.marques
    ? { ...l, morceaux: [...l.marques.map((p) => autour(l.entier!, p)), ...marquesDeBout(l, l.entier)] }
    : l

function garder(l: Ligne, p: Point): Ligne {
  const entier = l.entier ?? supports(l).find((t) => estSurTrait(p, t))
  if (!entier) return l
  return redessiner({ ...l, entier, marques: [...(l.marques ?? []), p] })
}

const dejaMarquee = (l: Ligne, p: Point) => !!l.marques?.some((q) => distance(p, q) <= DEMI / 2)

/** Ligne qu'on peut réduire en p : un seul trait complet y passe. */
const reductible = (l: Ligne, p: Point) =>
  supports(l).some((t) => t.type !== 'courbe' && estSurTrait(p, t)) &&
  !dejaMarquee(l, p) &&
  (!!l.entier || seulTrait(l))
const seulTrait = (l: Ligne) =>
  l.morceaux.length > 0 && marquesDeBout(l, l.morceaux[0]!).length === l.morceaux.length - 1

/**
 * Croisement désigné, et traits à y réduire : les cercles d'abord, puis les traits droits. On peut ainsi
 * réduire deux cercles sans toucher à la droite qui passe par leur croisement. Loin de tout croisement,
 * on marque un morceau du trait à l'endroit cliqué.
 */
export function viserReduction(
  a: Arbre,
  p: Point,
  fixes: readonly Trait[],
  rayon: number,
): { point: Point; lignes: readonly Ligne[]; croisement: boolean } | null {
  const visibles = lignesVisibles(a).filter((l) => !l.point)
  const point = accrocher(p, toutesIntersections([...fixes, ...visibles.flatMap(supports)]), rayon)
  if (point) {
    const passent = visibles.filter((l) => reductible(l, point))
    const ronds = passent.filter((l) => supports(l)[0]!.type === 'arc')
    const lignes = ronds.length > 0 ? ronds : passent
    return { point, lignes, croisement: true }
  }
  const proches = visibles
    .flatMap((ligne) => supports(ligne).map((t) => ({ ligne, t, ecart: ecartTrait(p, t) })))
    .filter((x) => x.ecart <= rayon)
    .sort((x, y) => x.ecart - y.ecart)
  for (const { ligne, t } of proches) {
    const pied = projeter(p, t)
    if (pied && reductible(ligne, pied)) return { point: pied, lignes: [ligne], croisement: false }
  }
  return null
}

function projeter(p: Point, t: Trait): Point | null {
  if (t.type === 'courbe') return null
  if (t.type === 'arc') {
    const d = distance(p, t.centre)
    return d > 0 ? pointSurRegle(t.rayon, t.centre, p) : null
  }
  const n = distance(t.a, t.b)
  const k = ((p.x - t.a.x) * (t.b.x - t.a.x) + (p.y - t.a.y) * (t.b.y - t.a.y)) / n
  return pointSurRegle(Math.max(0, Math.min(n, k)), t.a, t.b)
}

export function reduire(a: Arbre, p: Point, fixes: readonly Trait[], rayon: number): Arbre {
  const vise = viserReduction(a, p, fixes, rayon)
  if (!vise || vise.lignes.length === 0) return a
  return construire(
    a,
    a.lignes.map((l) => (vise.lignes.includes(l) ? garder(l, vise.point) : l)),
  )
}

/** Retrouve le trait complet. */
export function rendreEntier(a: Arbre, numero: number): Arbre {
  return construire(
    a,
    a.lignes.map((l) => {
      if (l.numero !== numero || !l.entier) return l
      const { entier, marques: _, ...reste } = l
      return { ...reste, morceaux: [entier, ...marquesDeBout(l, entier)] }
    }),
  )
}

// --- Les petits arcs suivent leur croisement -------------------------------------------------------

/** Arc assez court pour n'être qu'un coup de compas, et non une partie de la figure. */
const estCoup = (t: Trait | undefined): t is Arc => t?.type === 'arc' && t.etendue <= 1

/**
 * Quand un rayon change, le croisement se déplace : les petits morceaux tracés à cet endroit s'y
 * replacent. Rien d'autre n'est recalculé (décision D88).
 */
function suivreCroisements(avant: readonly Ligne[], apres: readonly Ligne[], fixes: readonly Trait[]): Ligne[] {
  const changee = (i: number) => avant[i] !== apres[i]
  /** Nouvelle place du croisement situé en p sur la ligne i, ou null s'il n'a pas bougé. */
  const deplacer = (i: number, p: Point): Point | null => {
    const [moi, moiApres] = [supports(avant[i]!)[0]!, supports(apres[i]!)[0]!]
    const entiers = (t: Trait): Trait => (estCoup(t) ? { ...t, debut: 0, etendue: TOUR } : t)
    const autres: [Trait, Trait, boolean][] = [
      ...avant.flatMap((l, j) =>
        j === i ? [] : supports(l).map((t, k): [Trait, Trait, boolean] => [t, supports(apres[j]!)[k] ?? t, changee(j)]),
      ),
      ...fixes.map((t): [Trait, Trait, boolean] => [t, t, false]),
    ]
    const croise = autres
      .filter(([t, , bouge]) => (changee(i) || bouge) && ecartTrait(p, entiers(t)) <= 1e-4)
      .sort((x, y) => Number(y[2]) - Number(x[2]))
    for (const [, t] of croise) {
      const points = intersections(entiers(moiApres), entiers(t))
      if (points.length > 0) return points.reduce((m, q) => (distance(q, p) < distance(m, p) ? q : m))
    }
    // Plus de croisement : le morceau reste dans la même direction.
    return changee(i) && moi.type === 'arc' && moiApres.type === 'arc'
      ? pointSurRegle(moiApres.rayon, moiApres.centre, p)
      : null
  }
  return apres.map((l, i) => {
    if (l.marques && l.entier) {
      const marques = l.marques.map((p) => deplacer(i, p) ?? p).filter((p) => ecartTrait(p, l.entier!) <= 1e-4)
      return marques.some((p, k) => p !== l.marques![k]) || marques.length !== l.marques.length
        ? redessiner({ ...l, marques: marques.length > 0 ? marques : [finDe(l.entier)] })
        : redessiner(l)
    }
    const [t] = avant[i]!.morceaux
    if (l.morceaux.length !== 1 || !estCoup(t)) return l
    const milieu = t.debut + t.etendue / 2
    const centreCoup = { x: t.centre.x + t.rayon * Math.cos(milieu), y: t.centre.y + t.rayon * Math.sin(milieu) }
    const p = avant
      .flatMap((m, j) => (j === i ? [] : supports(m)))
      .concat(fixes)
      .flatMap((m) => intersections(t, m))
      .sort((x, y) => distance(x, centreCoup) - distance(y, centreCoup))[0]
    const q = p && deplacer(i, p)
    if (!q) return l
    const nouveau = l.morceaux[0] as Arc
    return {
      ...l,
      morceaux: [
        arc(
          nouveau.centre,
          nouveau.rayon,
          nouveau.debut + angleDe(t, q) - angleDe(t, p),
          nouveau.etendue,
          nouveau.crayon,
        ),
      ],
    }
  })
}

const finDe = (t: Trait): Point =>
  t.type === 'segment'
    ? t.b
    : t.type === 'arc'
      ? { x: t.centre.x + t.rayon * Math.cos(t.debut), y: t.centre.y + t.rayon * Math.sin(t.debut) }
      : t.points[0]!
