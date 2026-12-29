import { ajouterTrait } from '../geometrie/fusion'
import { ajuster } from '../geometrie/ajuster'
import { boutProche, prolonger, type Bout } from '../geometrie/prolonger'
import { TOUR, confondus, type Point, type Trait } from '../geometrie/traits'
import { coteDe, nettoyerLiens } from './cotes'
import { ecartTrait } from './gestes'
import type { Appui, Suivi } from './suivi'

export type Genre = 'segment' | 'droite' | 'equerre' | 'rond' | 'courbe' | 'point'

/** Une ligne de l'arbre : un geste de l'élève, en plusieurs morceaux si on l'a ajusté. */
export interface Ligne {
  numero: number
  morceaux: readonly Trait[]
  genre: Genre
  /** Point placé par l'élève. Il sert de repère, mais ne prouve aucune construction (D103). */
  point?: Point
  nom?: string
  cachee?: boolean
  /** Trait complet, quand on n'en garde que des petits morceaux aux endroits de `marques` (D124). */
  entier?: Trait
  marques?: readonly Point[]
  /** Les lignes de même `lien` ont toujours la même cote (décision D123). */
  lien?: number
  /** Cote affichée sur la feuille. */
  cotee?: boolean
  /** Ce sur quoi l'élève s'est appuyé pour tracer (décision D128). */
  suivi?: Suivi
  /** Un de ces appuis n'existe plus : la ligne est restée à son ancienne place. */
  perdu?: boolean
}

/**
 * Le dessin et son arbre de construction (décision D88). Les lignes placées après la barre de
 * reprise sont en attente : elles ne sont ni affichées, ni vérifiées.
 */
export interface Arbre {
  lignes: readonly Ligne[]
  reprise: number
  /** Traits actifs, fondus entre eux (décision D41). Une ligne cachée compte toujours. */
  traits: readonly Trait[]
  /** Données dont l'élève a montré ou caché la cote, par leur rang. */
  cotesChangees?: readonly number[]
}

export const ARBRE_VIDE: Arbre = { lignes: [], reprise: 0, traits: [] }

const fondre = (lignes: readonly Ligne[]) =>
  lignes.flatMap((l) => l.morceaux).reduce<readonly Trait[]>(ajouterTrait, [])

export const construire = (a: Arbre, lignes: readonly Ligne[], reprise = a.reprise): Arbre => ({
  ...a,
  lignes,
  reprise,
  traits: fondre(lignes.slice(0, reprise)),
})

/** Lignes que l'on voit sur la feuille. */
export const lignesVisibles = (a: Arbre) => a.lignes.slice(0, a.reprise).filter((l) => !l.cachee)

export const traitsVisibles = (a: Arbre): readonly Trait[] =>
  a.lignes.some((l) => l.cachee) ? fondre(lignesVisibles(a)) : a.traits

function inserer(a: Arbre, ligne: Omit<Ligne, 'numero'>): Arbre {
  const numero = Math.max(0, ...a.lignes.map((l) => l.numero)) + 1
  const lignes = [...a.lignes]
  lignes.splice(a.reprise, 0, { numero, ...ligne })
  return construire(a, lignes, a.reprise + 1)
}

/** Le nouveau trait se place juste avant la barre de reprise. */
export const ajouterLigne = (a: Arbre, morceaux: readonly Trait[], genre: Genre = 'segment', suivi?: Suivi): Arbre =>
  inserer(a, { morceaux, genre, suivi })

/** Renvoie le même arbre si un point visible est déjà à cet endroit. */
export const ajouterPoint = (a: Arbre, point: Point, appui?: Appui): Arbre =>
  lignesVisibles(a).some((l) => l.point && confondus(l.point, point)) ? a : inserer(a, { morceaux: [], genre: 'point', point, suivi: appui && { type: 'points', points: [appui] } })

/** Trait visible désigné par la souris. À égale distance, le plus récent l'emporte. */
export interface Designe {
  numero: number
  morceau: number
}

export function designer(
  a: Arbre,
  p: Point,
  rayon: number,
  convient: (t: Trait) => boolean = () => true,
): Designe | null {
  let vise: (Designe & { ecart: number }) | null = null
  for (const l of lignesVisibles(a)) {
    for (const [morceau, t] of l.morceaux.entries()) {
      const ecart = ecartTrait(p, t)
      if (convient(t) && ecart <= rayon && (!vise || ecart <= vise.ecart + 1e-6)) vise = { numero: l.numero, morceau, ecart }
    }
  }
  return vise && { numero: vise.numero, morceau: vise.morceau }
}

const lire = (a: Arbre, { numero, morceau }: Designe) => a.lignes.find((l) => l.numero === numero)?.morceaux[morceau]

/** Ce que le trait désigné peut croiser : les données et les autres traits visibles. */
const autresTraits = (a: Arbre, fixes: readonly Trait[], trait: Trait) =>
  [...fixes, ...lignesVisibles(a).flatMap((l) => l.morceaux)].filter((t) => t !== trait)

const sansLongueur = (s: Suivi | undefined): Suivi | undefined => (s?.type === 'droit' ? { ...s, longueur: undefined, ecart: undefined } : s)

function remplacer(a: Arbre, { numero, morceau }: Designe, par: readonly Trait[]): Arbre {
  const lignes = a.lignes.map((l) => {
    if (l.numero !== numero) return l
    const { entier: _, marques: __, ...reste } = l
    const change: Ligne = { ...reste, morceaux: l.morceaux.flatMap((t, i) => (i === morceau ? par : [t])) }
    // Un trait étiré ou coupé n'a plus la cote des autres : il quitte leur lien.
    const [avant, apres] = [coteDe(l), coteDe(change)]
    return avant && apres && Math.abs(avant.mm - apres.mm) <= 1e-9
      ? change
      : { ...change, lien: undefined, suivi: sansLongueur(change.suivi) }
  })
  return lignes.find((l) => l.numero === numero)!.morceaux.length === 0
    ? supprimerLigne(a, numero)
    : construire(a, nettoyerLiens(lignes))
}

/** Retire la partie d'un trait comprise entre ses deux croisements voisins (décision D98). */
export function ajusterArbre(
  a: Arbre,
  p: Point,
  fixes: readonly Trait[],
  rayon: number,
): { arbre: Arbre; retire: Trait } | null {
  const vise = designer(a, p, rayon)
  const trait = vise && lire(a, vise)
  if (!trait) return null
  const { retire, reste } = ajuster(trait, p, autresTraits(a, fixes, trait))
  return { retire, arbre: remplacer(a, vise, reste) }
}

/** Bout de trait que l'on peut étirer. */
export type Poignee = Designe & { bout: Bout }

/** Un cercle entier n'a pas de bout : il ne gêne pas la saisie d'un trait voisin. */
export function saisirBout(a: Arbre, p: Point, rayon: number): Poignee | null {
  const vise = designer(a, p, rayon, (t) => boutProche(t, p) !== null)
  const trait = vise && lire(a, vise)
  const bout = trait && boutProche(trait, p)
  return vise && bout ? { ...vise, bout } : null
}

/** Étire le trait jusqu'à l'endroit visé, le long de lui-même (décision D106). */
export function prolongerArbre(
  a: Arbre,
  poignee: Poignee,
  p: Point,
  fixes: readonly Trait[],
  rayon: number,
): { arbre: Arbre; trait: Trait } | null {
  const trait = lire(a, poignee)
  const nouveau = trait && prolonger(trait, poignee.bout, p, autresTraits(a, fixes, trait), rayon)
  return nouveau ? { trait: nouveau, arbre: remplacer(a, poignee, [nouveau]) } : null
}

export function supprimerLigne(a: Arbre, numero: number): Arbre {
  const rang = a.lignes.findIndex((l) => l.numero === numero)
  if (rang < 0) return a
  return construire(
    a,
    nettoyerLiens(a.lignes.filter((l) => l.numero !== numero)),
    rang < a.reprise ? a.reprise - 1 : a.reprise,
  )
}

/** Cacher ou renommer ne change pas le dessin : `traits` reste le même. */
export function modifierLigne(a: Arbre, numero: number, change: Pick<Ligne, 'nom' | 'cachee' | 'cotee'>): Arbre {
  return { ...a, lignes: a.lignes.map((l) => (l.numero === numero ? { ...l, ...change } : l)) }
}

export function reprendre(a: Arbre, reprise: number): Arbre {
  const r = Math.max(0, Math.min(a.lignes.length, reprise))
  return r === a.reprise ? a : construire(a, a.lignes, r)
}

/** Cercle entier, et non une partie seulement. */
export const estCercle = ({ entier, morceaux: [m] }: Ligne, t = entier ?? m) => t?.type === 'arc' && t.etendue >= TOUR - 1e-9

/** Nom affiché dans l'arbre. En examen, il reste neutre pour ne donner aucun indice (décision D91). */
export function nommerLigne(l: Ligne, neutre: boolean): string {
  if (l.nom) return l.nom
  if (neutre) return `${l.point ? 'Point' : 'Trait'} ${l.numero}`
  const t = l.morceaux[0]
  if (t?.type === 'arc') return `${estCercle(l) ? 'Cercle' : 'Arc'} ${l.numero}`
  return `${NOMS[l.genre]} ${l.numero}`
}

const NOMS: Record<Genre, string> = {
  segment: 'Segment',
  droite: 'Droite',
  equerre: 'Trait d’équerre',
  rond: 'Arc',
  courbe: 'Courbe',
  point: 'Point',
}
