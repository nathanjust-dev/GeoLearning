import { creerBissectrice, creerReport, creerSoixante, figureBissectrice, figureReport, figureSoixante } from './angles'
import {
  DemonstrationBissectrice,
  DemonstrationReport,
  DemonstrationSoixante,
  MODELE_BISSECTRICE,
  MODELE_REPORT,
  MODELE_SOIXANTE,
} from './DemonstrationAngles'
import { NiveauGeometrie } from './NiveauGeometrie'
import { COMMUN, ExamenDroite, type Sujet } from './NiveauxDroites'
import type { ProprietesExamen, ProprietesNiveau } from './types'

const BISSECTRICE = {
  ...COMMUN,
  titre: 'Bissectrice d’un angle',
  intro: 'La bissectrice partage un angle en deux angles égaux. Construisez celle de l’angle de sommet S, à la règle et au compas, sans mesurer.',
  creer: (essai: number) => creerBissectrice(...figureBissectrice(essai)),
  conclusion: (
    <>
      <p>S et votre croisement sont chacun à égale distance des deux repères : la droite qui les joint partage l’angle en deux.</p>
      <p>En recommençant sur chaque moitié, on obtient le quart de l’angle, puis le huitième.</p>
    </>
  ),
  Exemple: DemonstrationBissectrice,
  modele: MODELE_BISSECTRICE,
}

const REPORT = {
  ...COMMUN,
  titre: 'Report d’un angle',
  intro: 'Recopiez l’angle de sommet S sur la demi-droite qui part de T, à la règle et au compas, sans rapporteur. Les deux côtés de la demi-droite sont acceptés.',
  creer: (essai: number) => creerReport(...figureReport(essai)),
  conclusion: (
    <>
      <p>Les deux arcs ont le même rayon et les deux écarts sont égaux : les triangles ont leurs trois côtés égaux, donc le même angle.</p>
      <p>Ce qui compte est l’écart entre les croisements. La longueur des côtés dessinés, elle, ne change pas l’angle.</p>
    </>
  ),
  Exemple: DemonstrationReport,
  modele: MODELE_REPORT,
}

const SOIXANTE = {
  ...COMMUN,
  titre: 'Angle de 60°',
  intro: 'Construisez un angle de 60° de sommet O, sur la demi-droite donnée, à la règle et au compas. Les deux côtés de la demi-droite sont acceptés.',
  creer: (essai: number) => creerSoixante(...figureSoixante(essai)),
  conclusion: (
    <>
      <p>O, le croisement sur la demi-droite et votre dernier point forment un triangle équilatéral : ses trois angles mesurent 60°.</p>
      <p>Avec la bissectrice, vous obtenez aussi 30° puis 15°.</p>
    </>
  ),
  Exemple: DemonstrationSoixante,
  modele: MODELE_SOIXANTE,
}

export const NiveauBissectrice = (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={BISSECTRICE} />
export const NiveauReport = (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={REPORT} />
export const NiveauSoixante = (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={SOIXANTE} />

const SUJET_BISSECTRICE: Sujet = {
  titre: 'la bissectrice',
  enonce: 'Construisez la bissectrice de l’angle de sommet S, à la règle et au compas.',
  explication: 'Un arc de centre S donne un repère sur chaque côté. Deux arcs de même rayon, depuis ces repères, se croisent sur la bissectrice.',
  creer: BISSECTRICE.creer,
  modele: MODELE_BISSECTRICE,
}
const SUJET_REPORT: Sujet = {
  titre: 'le report d’un angle',
  enonce: 'Recopiez l’angle de sommet S sur la demi-droite qui part de T, à la règle et au compas.',
  explication: 'Le même arc est tracé depuis S et depuis T. L’écart entre les deux croisements du modèle, reporté sur l’arc de T, donne le second côté.',
  creer: REPORT.creer,
  modele: MODELE_REPORT,
}
const SUJET_SOIXANTE: Sujet = {
  titre: 'l’angle de 60°',
  enonce: 'Construisez un angle de 60° de sommet O sur la demi-droite donnée, à la règle et au compas.',
  explication: 'Un arc de centre O, puis un arc de même rayon depuis son croisement avec la demi-droite : ils se coupent au troisième sommet d’un triangle équilatéral.',
  creer: SOIXANTE.creer,
  modele: MODELE_SOIXANTE,
}

export const ExamenBissectrice = (props: ProprietesExamen) => <ExamenDroite {...props} sujet={SUJET_BISSECTRICE} />
export const ExamenReport = (props: ProprietesExamen) => <ExamenDroite {...props} sujet={SUJET_REPORT} />
export const ExamenSoixante = (props: ProprietesExamen) => <ExamenDroite {...props} sujet={SUJET_SOIXANTE} />
