import { Plan } from './plan'

/** Valeur de l'énoncé : fixe au premier essai, puis tirée entre deux bornes (décision D25). */
export type Hasard = (base: number, min: number, max: number) => number

export interface Trace {
  /** Clé d'enregistrement de la progression : ne jamais la changer. */
  id: string
  nom: string
  description: string
  enonce: string
  /** Ce qu'il faut retenir, affiché à la fin. */
  retenir: string
  /** Document lu d'où vient la méthode. */
  source: string
  /** La méthode est déduite de la source, sans y figurer telle quelle : à faire confirmer. */
  deduite?: boolean
  construire: (h: Hasard, p: Plan) => void
}

export interface Famille {
  nom: string
  /** Géométrie de base : ni équerre, ni mesure (décisions D13 et D14). */
  base: boolean
  traces: Trace[]
}

/** L'exemple animé montre toujours une autre figure que celle de l'élève (décision D23). */
export const EXEMPLE = -1

function tirage(essai: number): Hasard {
  if (essai === 0) return (base) => base
  let graine = 7
  const alea = essai === EXEMPLE ? () => (graine = (graine * 16807) % 2147483647) / 2147483647 : Math.random
  return (_, min, max) => Math.round(min + alea() * (max - min))
}

export function creerPlan(t: Trace, base: boolean, essai: number): Plan {
  const p = new Plan(!base)
  t.construire(tirage(essai), p)
  return p
}
