import { DemonstrationMediatrice, MODELE_MEDIATRICE } from './DemonstrationMediatrice'
import { creerMediatrice, segmentDeDepart } from './mediatrice'
import { NiveauGeometrie } from './NiveauGeometrie'
import type { ProprietesNiveau } from './types'

const CONTENU = {
  titre: 'La médiatrice d’un segment',
  intro:
    'La médiatrice de AB est la droite dont tous les points sont à la même distance de A et de B. Construisez-la à la règle et au compas, sans rien mesurer.',
  creer: (essai: number) => creerMediatrice(...segmentDeDepart(essai)),
  conclusion: (
    <>
      <p>
        Vos deux croisements sont chacun à la même distance de A et de B. Une seule droite passe par les
        deux : la médiatrice.
      </p>
      <p>
        Elle coupe AB en son milieu et à angle droit. Vous savez donc maintenant trouver un milieu et
        tracer un angle droit sans équerre ni mesure.
      </p>
    </>
  ),
  recommencer: 'Recommencer avec un autre segment',
  Exemple: DemonstrationMediatrice,
  modele: MODELE_MEDIATRICE,
  boutonExemple: 'Voir le geste sur un autre segment',
}

export const NiveauMediatrice = (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={CONTENU} />
