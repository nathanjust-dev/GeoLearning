import { ajouterTrait } from '../geometrie/fusion'
import { gommer } from '../geometrie/gomme'
import type { Point, Trait } from '../geometrie/traits'

/** Une ligne de l'arbre : un geste de l'élève, en plusieurs morceaux si la gomme y est passée. */
export interface Ligne {
  numero: number
  morceaux: readonly Trait[]
  /** Tracée le long de l'équerre. */
  equerre: boolean
  nom?: string
  cachee?: boolean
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
}

export const ARBRE_VIDE: Arbre = { lignes: [], reprise: 0, traits: [] }

const fondre = (lignes: readonly Ligne[]) =>
  lignes.flatMap((l) => l.morceaux).reduce<readonly Trait[]>(ajouterTrait, [])

const construire = (lignes: readonly Ligne[], reprise: number): Arbre => ({
  lignes,
  reprise,
  traits: fondre(lignes.slice(0, reprise)),
})

/** Lignes que l'on voit sur la feuille. */
export const lignesVisibles = (a: Arbre) => a.lignes.slice(0, a.reprise).filter((l) => !l.cachee)

export const traitsVisibles = (a: Arbre): readonly Trait[] =>
  a.lignes.some((l) => l.cachee) ? fondre(lignesVisibles(a)) : a.traits

/** Le nouveau trait se place juste avant la barre de reprise. */
export function ajouterLigne(a: Arbre, trait: Trait, equerre = false): Arbre {
  const numero = Math.max(0, ...a.lignes.map((l) => l.numero)) + 1
  const lignes = [...a.lignes]
  lignes.splice(a.reprise, 0, { numero, morceaux: [trait], equerre })
  return construire(lignes, a.reprise + 1)
}

/** La gomme n'agit que sur ce qui est visible. Renvoie le même arbre si rien n'est touché. */
export function gommerArbre(a: Arbre, centre: Point, rayon: number): Arbre {
  const lignes = a.lignes.map((l, i) => {
    if (i >= a.reprise || l.cachee) return l
    const morceaux = gommer(l.morceaux, centre, rayon)
    return morceaux === l.morceaux ? l : { ...l, morceaux }
  })
  if (lignes.every((l, i) => l === a.lignes[i])) return a
  const vides = lignes.slice(0, a.reprise).filter((l) => l.morceaux.length === 0).length
  return construire(
    lignes.filter((l) => l.morceaux.length > 0),
    a.reprise - vides,
  )
}

export function supprimerLigne(a: Arbre, numero: number): Arbre {
  const rang = a.lignes.findIndex((l) => l.numero === numero)
  if (rang < 0) return a
  return construire(
    a.lignes.filter((l) => l.numero !== numero),
    rang < a.reprise ? a.reprise - 1 : a.reprise,
  )
}

/** Cacher ou renommer ne change pas le dessin : `traits` reste le même. */
export function modifierLigne(a: Arbre, numero: number, change: Pick<Ligne, 'nom' | 'cachee'>): Arbre {
  return { ...a, lignes: a.lignes.map((l) => (l.numero === numero ? { ...l, ...change } : l)) }
}

export function reprendre(a: Arbre, reprise: number): Arbre {
  const r = Math.max(0, Math.min(a.lignes.length, reprise))
  return r === a.reprise ? a : construire(a.lignes, r)
}

/**
 * Nom affiché dans l'arbre. En examen, il reste neutre pour ne donner aucun indice (décision D91).
 * Le rayon n'est écrit que pour les pièces : la géométrie de base se fait sans mesurer (D13).
 */
export function nommerLigne(l: Ligne, neutre: boolean, avecMesures: boolean): string {
  if (l.nom) return l.nom
  if (neutre) return `Trait ${l.numero}`
  const t = l.morceaux[0]
  if (t?.type === 'arc') {
    const rayon = avecMesures ? `, R ${t.rayon.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}` : ''
    return `${t.etendue >= 2 * Math.PI - 1e-9 ? 'Cercle' : 'Arc'} ${l.numero}${rayon}`
  }
  return `${l.equerre ? 'Trait d’équerre' : 'Droite'} ${l.numero}`
}
