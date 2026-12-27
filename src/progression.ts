import { useCallback, useState } from 'react'

/** Progression gardée dans le navigateur, sans compte ni serveur (décisions D38 et D72). */
export interface Suivi {
  /** Apprentissages menés jusqu'au bout. */
  apprentissages: number
  /** Examens rendus. */
  examens: number
  meilleur: Bilan | null
}

export interface Bilan {
  justes: number
  total: number
}

export type Progression = Readonly<Record<string, Suivi>>

const CLE = 'geolearning.progression.v1'
export const VIDE: Suivi = { apprentissages: 0, examens: 0, meilleur: null }

export const suiviDe = (p: Progression, id: string): Suivi => (Object.hasOwn(p, id) ? p[id]! : VIDE)

/** Un niveau est réussi quand un examen est entièrement juste (décision D70). */
export const estReussi = ({ meilleur }: Suivi) => meilleur !== null && meilleur.justes === meilleur.total

/** L'examen s'ouvre une fois l'apprentissage mené jusqu'au bout (décision D74). */
export const examenOuvert = ({ apprentissages }: Suivi) => apprentissages > 0

export function ajouterApprentissage(p: Progression, id: string): Progression {
  const s = suiviDe(p, id)
  return { ...p, [id]: { ...s, apprentissages: s.apprentissages + 1 } }
}

export function ajouterExamen(p: Progression, id: string, bilan: Bilan): Progression {
  const s = suiviDe(p, id)
  const mieux = !s.meilleur || bilan.justes / bilan.total > s.meilleur.justes / s.meilleur.total
  return { ...p, [id]: { ...s, examens: s.examens + 1, meilleur: mieux ? bilan : s.meilleur } }
}

/** Le premier bloc est ouvert ; les autres attendent les niveaux indispensables du précédent (D33). */
export function blocOuvert(
  blocs: readonly { niveaux: readonly { id: string; indispensable: boolean }[] }[],
  rang: number,
  p: Progression,
  deblocageActif: boolean,
): boolean {
  if (!deblocageActif) return true
  return blocs
    .slice(0, rang)
    .every((b) => b.niveaux.every((n) => !n.indispensable || estReussi(suiviDe(p, n.id))))
}

/** Lit une progression enregistrée. Ce qui est abîmé est ignoré, le reste est gardé. */
export function decoder(texte: string | null): Progression {
  let brut: unknown
  try {
    brut = JSON.parse(texte ?? '{}')
  } catch {
    return {}
  }
  if (!estObjet(brut)) return {}
  return Object.fromEntries(
    Object.entries(brut).flatMap(([id, s]) => {
      if (!estObjet(s) || !estCompte(s.apprentissages) || !estCompte(s.examens)) return []
      const m = s.meilleur
      const meilleur =
        estObjet(m) && estCompte(m.justes) && estCompte(m.total) && m.total > 0 && m.justes <= m.total
          ? { justes: m.justes, total: m.total }
          : null
      return [[id, { apprentissages: s.apprentissages, examens: s.examens, meilleur }]]
    }),
  )
}

const estObjet = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)
const estCompte = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0

/** Le navigateur peut refuser l'enregistrement (navigation privée, réglages de l'école). */
function lire(): { progression: Progression; disponible: boolean } {
  try {
    return { progression: decoder(localStorage.getItem(CLE)), disponible: true }
  } catch {
    return { progression: {}, disponible: false }
  }
}

export function useProgression() {
  const [etat, setEtat] = useState(lire)
  const modifier = useCallback(
    (changer: (p: Progression) => Progression) => {
      // On relit avant d'écrire, pour ne pas effacer ce qu'un autre onglet a enregistré.
      const lu = lire()
      const progression = changer(lu.disponible && etat.disponible ? lu.progression : etat.progression)
      let disponible = true
      try {
        localStorage.setItem(CLE, JSON.stringify(progression))
      } catch {
        disponible = false
      }
      setEtat({ progression, disponible })
    },
    [etat],
  )
  /** Efface la progression de ce navigateur, par exemple avant de laisser l'ordinateur (décision D76). */
  const effacer = useCallback(() => {
    let disponible = true
    try {
      localStorage.removeItem(CLE)
    } catch {
      disponible = false
    }
    setEtat({ progression: {}, disponible })
  }, [])
  return { ...etat, modifier, effacer }
}
