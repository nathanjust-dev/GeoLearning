import type { ComponentType } from 'react'
import { ExamenMediatrice } from './niveaux/ExamenMediatrice'
import { ExamenVirole } from './niveaux/ExamenVirole'
import { NiveauMediatrice } from './niveaux/NiveauMediatrice'
import { NiveauVirole } from './niveaux/NiveauVirole'
import type { ProprietesExamen, ProprietesNiveau } from './niveaux/types'

export interface Niveau {
  /** Clé d'enregistrement de la progression : ne jamais la changer. */
  id: string
  nom: string
  description: string
  /** Un bloc est réussi quand tous ses niveaux indispensables le sont (décision D33). */
  indispensable: boolean
  Apprentissage: ComponentType<ProprietesNiveau>
  Examen: ComponentType<ProprietesExamen>
}

export interface Bloc {
  nom: string
  niveaux: Niveau[]
}

export const PARCOURS: Bloc[] = [
  {
    nom: 'Géométrie de base',
    niveaux: [
      {
        id: 'mediatrice',
        nom: 'Médiatrice d’un segment',
        description: 'Trouver un milieu et un angle droit, à la règle et au compas.',
        indispensable: true,
        Apprentissage: NiveauMediatrice,
        Examen: ExamenMediatrice,
      },
    ],
  },
  {
    nom: 'Pièces par lignes parallèles',
    niveaux: [
      {
        id: 'virole-droite',
        nom: 'Virole droite',
        description: 'Calculer la longueur développée et tracer le rectangle.',
        indispensable: true,
        Apprentissage: NiveauVirole,
        Examen: ExamenVirole,
      },
    ],
  },
]

/** Tout reste ouvert tant que le parcours compte trop peu de niveaux (décision D71). */
export const DEBLOCAGE_ACTIF: boolean = false
