import type { ComponentType } from 'react'
import { ExamenMediatrice } from './niveaux/ExamenMediatrice'
import { ExamenVirole } from './niveaux/ExamenVirole'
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
import type { NomVignette } from './Vignette'

/** Niveau prévu, montré dans le menu avant d'être réalisé. */
export interface Fiche {
  /** Clé d'enregistrement de la progression : ne jamais la changer. */
  id: string
  nom: string
  description: string
  vignette: NomVignette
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
      {
        nom: 'Divisions',
        niveaux: [
          { id: 'division-segment', nom: 'Segment en parties égales', description: 'Diviser une longueur sans calcul.', vignette: 'segment' },
          { id: 'division-cercle', nom: 'Cercle en 6 et 12', description: 'Préparer les divisions d’une virole.', vignette: 'cercle' },
          { id: 'report-cordes', nom: 'Report de cordes', description: 'Comprendre pourquoi on calcule π × D.', vignette: 'cordes' },
        ],
      },
      {
        nom: 'Cercles et raccordements',
        niveaux: [
          { id: 'tangente', nom: 'Tangente', description: 'Mener une tangente à un cercle.', vignette: 'tangente' },
          { id: 'centre-arc', nom: 'Centre d’un arc', description: 'Retrouver un centre perdu.', vignette: 'centre' },
          { id: 'raccordement', nom: 'Raccordement', description: 'Relier deux droites par un arc.', vignette: 'raccord' },
        ],
      },
    ],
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
          { id: 'virole-biais', nom: 'Virole coupée en biais', description: 'Développer une coupe inclinée.', vignette: 'biais' },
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
