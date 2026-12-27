import { createContext, type ReactNode } from 'react'

/** Retour au menu et choix du mode, placés dans la barre d'outils pour laisser la hauteur au dessin (D120). */
export const Entete = createContext<ReactNode>(null)
