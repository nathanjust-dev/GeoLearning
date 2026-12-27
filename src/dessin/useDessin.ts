import { useCallback, useMemo, useState } from 'react'
import type { Trait } from '../geometrie/traits'
import { ARBRE_VIDE, type Arbre } from './arbre'

/** Le dessin de l'élève, avec annulation et rétablissement illimités (décisions D17 et D48). */
export interface Dessin {
  arbre: Arbre
  /** Traits comptés par la vérification. */
  traits: readonly Trait[]
  enregistrer: (arbre: Arbre) => void
  annuler: () => void
  retablir: () => void
  peutAnnuler: boolean
  peutRetablir: boolean
}

export function useDessin(): Dessin {
  const [{ etats, position }, setHistorique] = useState<{ etats: Arbre[]; position: number }>({
    etats: [ARBRE_VIDE],
    position: 0,
  })

  const enregistrer = useCallback((arbre: Arbre) => {
    setHistorique((h) =>
      h.etats[h.position] === arbre
        ? h
        : { etats: [...h.etats.slice(0, h.position + 1), arbre], position: h.position + 1 },
    )
  }, [])
  const annuler = useCallback(
    () => setHistorique((h) => ({ ...h, position: Math.max(0, h.position - 1) })),
    [],
  )
  const retablir = useCallback(
    () => setHistorique((h) => ({ ...h, position: Math.min(h.etats.length - 1, h.position + 1) })),
    [],
  )
  return useMemo(
    () => ({
      arbre: etats[position]!,
      traits: etats[position]!.traits,
      enregistrer,
      annuler,
      retablir,
      peutAnnuler: position > 0,
      peutRetablir: position < etats.length - 1,
    }),
    [etats, position, enregistrer, annuler, retablir],
  )
}
