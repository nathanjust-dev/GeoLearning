import type { Valeurs } from '../calcul/calcul'
import { EPSILON, confondus, distance, type Point, type Segment, type Trait } from '../geometrie/traits'
import type { Arbre, Ligne } from './arbre'
import { traitFini } from './croquis'
import { pointSurRegle } from './gestes'

/** Cote d'un trait : le rayon d'un cercle ou d'un arc, la longueur d'un segment (décision D122). */
export interface CoteTrait {
  sorte: 'R' | 'L'
  mm: number
}

/** Petit trait en travers, qui marque le bout d'un segment de longueur imposée (décision D45). */
export const estMarque = (m: Trait, t: Segment) =>
  m.type === 'segment' &&
  Math.abs(distance(m.a, m.b) - 8) <= EPSILON &&
  Math.abs((m.b.x - m.a.x) * (t.b.x - t.a.x) + (m.b.y - m.a.y) * (t.b.y - t.a.y)) <= EPSILON * distance(t.a, t.b)

/** Trait qui porte la cote de la ligne. Un segment coupé en plusieurs n'en a plus. */
export function porteur(l: Ligne): Trait | null {
  if (l.entier) return l.entier
  const [t, ...suite] = l.morceaux
  if (t?.type === 'arc') {
    const meme = (m: Trait) =>
      m.type === 'arc' && confondus(m.centre, t.centre) && Math.abs(m.rayon - t.rayon) <= EPSILON
    return suite.every(meme) ? t : null
  }
  return t?.type === 'segment' && suite.every((m) => estMarque(m, t)) ? t : null
}

export const mesurer = (t: Trait): CoteTrait | null =>
  t.type === 'arc' ? { sorte: 'R', mm: t.rayon } : t.type === 'segment' ? { sorte: 'L', mm: distance(t.a, t.b) } : null

/** Une droite entière n'a pas de longueur à donner : elle s'arrête aux bords de la feuille. */
export function coteDe(l: Ligne): CoteTrait | null {
  const t = l.genre === 'droite' ? null : porteur(l)
  return t && mesurer(t)
}

/** La ligne à sa nouvelle cote. Le centre, ou le départ du segment, ne bouge pas. */
export function mettreACote(l: Ligne, mm: number): Ligne {
  const t = porteur(l)
  const agrandir = <T extends Trait>(m: T): T => (m.type === 'arc' ? { ...m, rayon: mm } : m)
  if (t?.type === 'arc') {
    return { ...l, morceaux: l.morceaux.map(agrandir), ...(l.entier && { entier: agrandir(l.entier) }) }
  }
  if (t?.type !== 'segment') return l
  const morceaux = traitFini(t.a, pointSurRegle(mm, t.a, t.b), t.crayon, true)
  return l.entier ? { ...l, entier: morceaux[0]!, morceaux } : { ...l, morceaux }
}

/** Marque de bout d'un segment réduit, à garder avec ses petits morceaux. */
export const marquesDeBout = (l: Ligne, entier: Trait): Trait[] =>
  entier.type === 'segment' ? l.morceaux.filter((m) => m !== entier && estMarque(m, entier)) : []

/** Un lien n'a de sens qu'à deux : la dernière ligne d'un groupe est libérée. */
export function nettoyerLiens(lignes: readonly Ligne[]): readonly Ligne[] {
  const seule = (l: Ligne) => l.lien !== undefined && lignes.filter((m) => m.lien === l.lien).length < 2
  return lignes.some(seule) ? lignes.map((l) => (seule(l) ? { ...l, lien: undefined } : l)) : lignes
}

// --- Noms utilisables dans les calculs (décision D125) ---------------------------------------

export interface DonneeCotee {
  rang: number
  trait: Trait
  cote: CoteTrait
  /** « RO » pour le cercle de centre O, « AB » pour un segment, « a » pour la longueur de a à a′. */
  nom?: string
}

export function cotesDonnees(
  traits: readonly Trait[],
  points: readonly { nom: string; position: Point }[],
): DonneeCotee[] {
  const nomDe = (p: Point) => points.find((q) => confondus(q.position, p))?.nom
  return traits.flatMap((trait, rang): DonneeCotee[] => {
    const cote = mesurer(trait)
    if (!cote) return []
    if (trait.type === 'arc') {
      const c = nomDe(trait.centre)
      // La flèche d'un rayon part du centre : sans centre donné, elle dirait où il se trouve.
      return c ? [{ rang, trait, cote, nom: `R${c}` }] : []
    }
    const [a, b] = trait.type === 'segment' ? [nomDe(trait.a), nomDe(trait.b)] : []
    // Les petites marques de l'énoncé ne sont pas des longueurs à coter.
    if (!a && !b && cote.mm < 10) return []
    return [{ rang, trait, cote, nom: a && b ? (b === `${a}′` ? a : a + b) : undefined }]
  })
}

/** Nom de la cote d'un trait de l'élève : « R3 » pour le cercle 3, « L4 » pour le segment 4. */
export const nomCote = (l: Ligne) => `${coteDe(l)?.sorte ?? ''}${l.numero}`

export function valeursNommees(donnees: readonly DonneeCotee[], arbre: Arbre): Valeurs {
  return Object.fromEntries([
    ...arbre.lignes.flatMap((l) => {
      const c = coteDe(l)
      return c ? [[nomCote(l), c.mm]] : []
    }),
    ...donnees.flatMap((d) => (d.nom ? [[d.nom, d.cote.mm]] : [])),
  ])
}
