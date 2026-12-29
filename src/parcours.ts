import type { ComponentType } from 'react'
import { ExamenBiais } from './niveaux/ExamenBiais'
import { ExamenMediatrice } from './niveaux/ExamenMediatrice'
import { ExamenVirole } from './niveaux/ExamenVirole'
import { NiveauBiais } from './niveaux/NiveauBiais'
import { NiveauMediatrice } from './niveaux/NiveauMediatrice'
import { NiveauVirole } from './niveaux/NiveauVirole'
import {
  ExamenBissectrice,
  ExamenReport,
  ExamenSoixante,
  NiveauBissectrice,
  NiveauReport,
  NiveauSoixante,
} from './niveaux/NiveauxAngles'
import { ExamenParallele, ExamenPerpendiculaire, NiveauParallele, NiveauPerpendiculaire } from './niveaux/NiveauxDroites'
import type { ProprietesExamen, ProprietesNiveau } from './niveaux/types'
import { niveauxDe } from './traces/niveaux'
import { FAMILLES_BASE, FAMILLES_COMPLEXES } from './traces/familles'
import type { NomVignette } from './Vignette'
import type { Trait } from './geometrie/traits'

/** Niveau prévu, montré dans le menu avant d'être réalisé. */
export interface Fiche {
  /** Clé d'enregistrement de la progression : ne jamais la changer. */
  id: string
  nom: string
  description: string
  /** Image dessinée à la main, ou tirée de la construction : données, puis résultat. */
  vignette: NomVignette | { donnees: readonly Trait[]; resultat: readonly Trait[] }
}

export interface Niveau extends Fiche {
  /** La géométrie est réussie quand tous ses niveaux indispensables le sont (décisions D33 et D84). */
  indispensable: boolean
  Apprentissage: ComponentType<ProprietesNiveau>
  Examen: ComponentType<ProprietesExamen>
}

export interface SousModule {
  nom: string
  niveaux: (Niveau | Fiche)[]
}

export interface Module {
  nom: string
  description: string
  sousModules: SousModule[]
}

/**
 * Pendant le développement, tous les niveaux et examens sont ouverts (décision D111).
 * À remettre à `false` avant de donner l'application à des élèves (décisions D74 et D75).
 */
export const TOUT_OUVERT: boolean = true

export const estPret = (n: Niveau | Fiche): n is Niveau => 'Apprentissage' in n
export const niveauxPrets = (m: Module) => m.sousModules.flatMap((s) => s.niveaux).filter(estPret)

export const PARCOURS: Module[] = [
  {
    nom: 'Géométrie de base',
    description: 'Les constructions à la règle et au compas, à réussir avant toute pièce.',
    sousModules: [
      {
        nom: 'Droites',
        niveaux: [
          {
            id: 'mediatrice',
            nom: 'Médiatrice d’un segment',
            description: 'Trouver un milieu et un angle droit.',
            vignette: 'mediatrice',
            indispensable: true,
            Apprentissage: NiveauMediatrice,
            Examen: ExamenMediatrice,
          },
          {
            id: 'perpendiculaire',
            nom: 'Perpendiculaire',
            description: 'Élever une perpendiculaire en un point.',
            vignette: 'perpendiculaire',
            indispensable: true,
            Apprentissage: NiveauPerpendiculaire,
            Examen: ExamenPerpendiculaire,
          },
          {
            id: 'parallele',
            nom: 'Parallèle',
            description: 'Mener une parallèle par un point.',
            vignette: 'parallele',
            indispensable: true,
            Apprentissage: NiveauParallele,
            Examen: ExamenParallele,
          },
        ],
      },
      {
        nom: 'Angles',
        niveaux: [
          {
            id: 'bissectrice',
            nom: 'Bissectrice',
            description: 'Partager un angle en deux.',
            vignette: 'bissectrice',
            indispensable: false,
            Apprentissage: NiveauBissectrice,
            Examen: ExamenBissectrice,
          },
          {
            id: 'report-angle',
            nom: 'Report d’angle',
            description: 'Recopier un angle au compas.',
            vignette: 'angle',
            indispensable: false,
            Apprentissage: NiveauReport,
            Examen: ExamenReport,
          },
          {
            id: 'angle-60',
            nom: 'Angle de 60°',
            description: 'Construire un angle remarquable.',
            vignette: 'soixante',
            indispensable: false,
            Apprentissage: NiveauSoixante,
            Examen: ExamenSoixante,
          },
        ],
      },
      { nom: FAMILLES_BASE.divisions.nom, niveaux: niveauxDe(FAMILLES_BASE.divisions, ['division-segment', 'division-cercle']) },
      { nom: FAMILLES_BASE.cercles.nom, niveaux: niveauxDe(FAMILLES_BASE.cercles) },
    ],
  },
  {
    nom: 'Tracés complexes',
    description: 'Des constructions pour s’entraîner. L’équerre, la mesure et la longueur imposée sont permises.',
    sousModules: FAMILLES_COMPLEXES.map((f) => ({ nom: f.nom, niveaux: niveauxDe(f) })),
  },
  {
    nom: 'Pièces',
    description: 'Le développé de chaque pièce, du calcul au contour.',
    sousModules: [
      {
        nom: 'Vues et vraie grandeur',
        niveaux: [
          { id: 'vraie-grandeur', nom: 'Vraie grandeur', description: 'Trouver la longueur réelle d’une arête.', vignette: 'vues' },
        ],
      },
      {
        nom: 'Lignes parallèles',
        niveaux: [
          {
            id: 'virole-droite',
            nom: 'Virole droite',
            description: 'Calculer la longueur développée et tracer le rectangle.',
            vignette: 'virole',
            indispensable: true,
            Apprentissage: NiveauVirole,
            Examen: ExamenVirole,
          },
          {
            id: 'virole-biais',
            nom: 'Virole coupée en biais',
            description: 'Reporter les génératrices et tracer la courbe de la coupe.',
            vignette: 'biais',
            indispensable: true,
            Apprentissage: NiveauBiais,
            Examen: ExamenBiais,
          },
        ],
      },
      {
        nom: 'Lignes rayonnantes',
        niveaux: [
          { id: 'cone-droit', nom: 'Cône droit', description: 'Développer un secteur de cercle.', vignette: 'cone' },
        ],
      },
      {
        nom: 'Triangulation',
        niveaux: [
          { id: 'carre-rond', nom: 'Carré-rond', description: 'Passer d’un carré à un rond.', vignette: 'carre' },
        ],
      },
    ],
  },
]
