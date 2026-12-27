import { useState } from 'react'
import { corrigerDroite } from './correction'
import { DemonstrationParallele, DemonstrationPerpendiculaire, MODELE_PARALLELE, MODELE_PERPENDICULAIRE } from './DemonstrationDroites'
import { cibleRetenue, creerParallele, creerPerpendiculaire, figureParallele, figurePerpendiculaire, type ExerciceDroite } from './droites'
import { Examen } from './Examen'
import type { FigureModele } from './Modele'
import { NiveauGeometrie } from './NiveauGeometrie'
import type { ProprietesExamen, ProprietesNiveau } from './types'

export const COMMUN = {
  recommencer: 'Recommencer avec une autre figure',
  boutonExemple: 'Voir le geste sur une autre figure',
}

const PERPENDICULAIRE = {
  ...COMMUN,
  titre: 'Perpendiculaire en un point',
  intro: 'Le point P est sur la droite. Élevez en P la perpendiculaire à cette droite, à la règle et au compas, sans équerre ni mesure.',
  creer: (essai: number) => creerPerpendiculaire(...figurePerpendiculaire(essai)),
  conclusion: (
    <>
      <p>P est le milieu de vos deux repères, et votre croisement est à égale distance des deux : la droite qui les joint est leur médiatrice.</p>
      <p>Vous pouvez donc élever un angle droit n’importe où sur une ligne, même sans équerre assez grande.</p>
    </>
  ),
  Exemple: DemonstrationPerpendiculaire,
  modele: MODELE_PERPENDICULAIRE,
}

const PARALLELE = {
  ...COMMUN,
  titre: 'Parallèle passant par un point',
  intro: 'Le point P est en dehors de la droite. Tracez la parallèle à cette droite qui passe par P, à la règle et au compas, sans mesurer.',
  creer: (essai: number) => creerParallele(...figureParallele(essai)),
  conclusion: (
    <>
      <p>Le plus court chemin donne un losange : ses quatre côtés sont égaux, donc ses côtés opposés sont parallèles.</p>
      <p>Deux perpendiculaires l’une après l’autre donnent aussi une parallèle. L’application accepte les deux méthodes.</p>
    </>
  ),
  Exemple: DemonstrationParallele,
  modele: MODELE_PARALLELE,
}

export const NiveauPerpendiculaire = (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={PERPENDICULAIRE} />
export const NiveauParallele = (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={PARALLELE} />

export interface Sujet {
  titre: string
  enonce: string
  explication: string
  creer: (essai: number) => ExerciceDroite
  modele: FigureModele
}

export function ExamenDroite({ sujet, ...props }: ProprietesExamen & { sujet: Sujet }) {
  const [essai, setEssai] = useState(1)
  return <Epreuve key={essai} {...props} sujet={sujet} essai={essai} nouveau={() => setEssai((n) => n + 1)} />
}

function Epreuve({ sujet, essai, ...props }: ProprietesExamen & { sujet: Sujet; essai: number; nouveau: () => void }) {
  const [exercice] = useState(() => sujet.creer(essai))
  return (
    <Examen
      {...props}
      titre={sujet.titre}
      enonce={<p>{sujet.enonce} Laissez vos constructions visibles.</p>}
      modele={sujet.modele}
      donnees={exercice.donnees}
      corriger={(traits) => corrigerDroite(traits, exercice)}
      solution={(traits) => [cibleRetenue(traits, exercice.recherche)]}
      explication={<p>{sujet.explication}</p>}
    />
  )
}

const SUJET_PERPENDICULAIRE: Sujet = {
  titre: 'la perpendiculaire en un point',
  enonce: 'Élevez en P la perpendiculaire à la droite donnée, à la règle et au compas.',
  explication: 'Un cercle de centre P donne deux repères sur la droite. Deux arcs de même rayon, depuis ces repères, se croisent sur la perpendiculaire.',
  creer: PERPENDICULAIRE.creer,
  modele: MODELE_PERPENDICULAIRE,
}
const SUJET_PARALLELE: Sujet = {
  titre: 'la parallèle passant par un point',
  enonce: 'Tracez la parallèle à la droite donnée qui passe par P, à la règle et au compas.',
  explication: 'Trois arcs de même rayon suffisent : depuis P, depuis son croisement avec la droite, puis depuis le point suivant de la droite. Ils donnent le quatrième sommet d’un losange.',
  creer: PARALLELE.creer,
  modele: MODELE_PARALLELE,
}

export const ExamenPerpendiculaire = (props: ProprietesExamen) => <ExamenDroite {...props} sujet={SUJET_PERPENDICULAIRE} />
export const ExamenParallele = (props: ProprietesExamen) => <ExamenDroite {...props} sujet={SUJET_PARALLELE} />
