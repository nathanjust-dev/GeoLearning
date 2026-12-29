import { toutesIntersections } from '../geometrie/intersections'
import { confondus, distance, estSurTrait, type Point, type Trait } from '../geometrie/traits'
import { construire, lignesVisibles, type Arbre, type Ligne } from './arbre'
import { coteDe, marquesDeBout, mettreACote, nettoyerLiens } from './cotes'
import { accrocher, ecartTrait, pointSurRegle } from './gestes'
import { DEMI, autour, imposerCote, recalculer } from './suivi'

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
  const lignes = a.lignes.map((l) => (aChanger.includes(l) ? imposerCote(mettreACote(l, mm)) : l))
  return construire(a, recalculer(a.lignes, lignes, fixes))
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
  // Seule la première ligne du groupe peut encore tenir sa cote de ses appuis : les autres la suivent.
  const chef = liees.find((l) => l.lien === lien)!
  const imposees = liees.map((l) =>
    l.lien === lien && (l !== chef || l.numero === seconde || !finitSurAppui(l)) ? imposerCote(l) : l,
  )
  return { ...egale, lignes: nettoyerLiens(imposees) }
}

const finitSurAppui = ({ suivi, morceaux: [t] }: Ligne) =>
  suivi?.type !== 'droit' || (t?.type === 'segment' && confondus(t.b, suivi.vers.pos))

/** La ligne garde sa cote, mais ne suit plus les autres. */
export const delier = (a: Arbre, numero: number): Arbre => ({
  ...a,
  lignes: nettoyerLiens(a.lignes.map((l) => (l.numero === numero ? { ...l, lien: undefined } : l))),
})

// --- Petits morceaux aux croisements ------------------------------------------------------------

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
