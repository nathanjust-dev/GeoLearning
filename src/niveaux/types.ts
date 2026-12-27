import type { Donnees } from '../dessin/Feuille'
import type { Trait } from '../geometrie/traits'
import type { Repere } from '../dessin/Feuille'

/** Réponse de la vérification. En cas d'erreur, on montre où et pourquoi, jamais la solution (D24). */
export type Resultat = { juste: true } | { juste: false; message: string; reperes: Repere[] }

export interface Etape {
  titre: string
  consigne: string
  verifier: (traits: readonly Trait[]) => Resultat
  /** Une question qui oriente, puis la méthode en mots. Le geste est montré à part (D23). */
  question: string
  methode: string
}

export interface Exercice {
  donnees: Donnees
  /** Cotes ou valeurs propres à ce tirage, ajoutées à l'énoncé. */
  precision?: string
  /** Ce que donnent ces valeurs, ajouté à la conclusion. */
  remarque?: string
  etapes: Etape[]
  /** Figure réussie, mise en couleur à la fin comme sur le modèle (décision D126). */
  resultat: (traits: readonly Trait[]) => Trait[]
}

export interface Bilan {
  /** Nombre d'étapes justes à la suite, depuis la première. */
  faites: number
  /** Erreur de la première étape non réussie, ou null si tout est juste. */
  erreur: Extract<Resultat, { juste: false }> | null
}

export function verifierExercice(etapes: readonly Etape[], traits: readonly Trait[]): Bilan {
  for (const [i, etape] of etapes.entries()) {
    const resultat = etape.verifier(traits)
    if (!resultat.juste) return { faites: i, erreur: resultat }
  }
  return { faites: etapes.length, erreur: null }
}

export interface ProprietesNiveau {
  /** Appelé une fois, quand toutes les étapes d'un essai sont réussies. */
  termine: () => void
}

export interface ProprietesExamen {
  /** Prévient l'application qu'un tracé serait perdu en changeant d'écran. */
  signaler: (enCours: boolean) => void
  /** Appelé quand l'élève rend son tracé. */
  rendu: (bilan: { justes: number; total: number }) => void
}
