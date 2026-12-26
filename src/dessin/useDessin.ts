import { useCallback, useMemo, useState } from 'react'
import type { Trait } from '../geometrie/traits'

/** Le dessin de l'élève, avec annulation et rétablissement illimités (décisions D17 et D48). */
export interface Dessin {
  traits: readonly Trait[]
  enregistrer: (traits: readonly Trait[]) => void
  annuler: () => void
  retablir: () => void
  peutAnnuler: boolean
  peutRetablir: boolean
}

export function useDessin(): Dessin {
  const [{ etats, position }, setHistorique] = useState<{
    etats: (readonly Trait[])[]
    position: number
  }>({ etats: [[]], position: 0 })

  const enregistrer = useCallback((traits: readonly Trait[]) => {
    setHistorique((h) => ({
      etats: [...h.etats.slice(0, h.position + 1), traits],
      position: h.position + 1,
    }))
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
      traits: etats[position]!,
      enregistrer,
      annuler,
      retablir,
      peutAnnuler: position > 0,
      peutRetablir: position < etats.length - 1,
    }),
    [etats, position, enregistrer, annuler, retablir],
  )
}
