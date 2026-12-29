import { useState } from 'react'
import { CalculExamen, useCalculExamen } from './CalculExamen'
import { TOLERANCE, feuilleVirole, viroleDeDepart } from './developpeVirole'
import { Examen } from './Examen'
import { calculVirole, corrigerVirole, nomsVirole, solutionVirole } from './correction'
import type { ProprietesExamen } from './types'

export function ExamenVirole(props: ProprietesExamen) {
  const [essai, setEssai] = useState(1)
  return <Epreuve key={essai} {...props} essai={essai} nouveau={() => setEssai((n) => n + 1)} />
}

function Epreuve(props: ProprietesExamen & { essai: number; nouveau: () => void }) {
  const [{ virole, donnees, depart }] = useState(() => {
    const virole = viroleDeDepart(props.essai)
    return { virole, ...feuilleVirole(virole) }
  })
  const calcul = useCalculExamen()

  return (
    <Examen
      titre="la virole droite"
      enonce={
        <p>
          Tracez le développé de cette virole en tôle, à partir de A, sur la ligne donnée. Les vues sont à
          l’échelle, les cotes en millimètres. Tolérance : ± {TOLERANCE} mm. Le jeu de soudage est négligé.
          Laissez vos constructions visibles.
        </p>
      }
      modele="virole"
      donnees={donnees}
      outilsPieces
      longueurProposee={calcul.longueur}
      reponses={<CalculExamen {...calcul} />}
      corriger={(traits) => corrigerVirole(traits, virole, depart, calcul.texte)}
      solution={(traits) => solutionVirole(traits, virole, depart)}
      noms={(traits) => nomsVirole(traits, virole, depart)}
      explication={calculVirole(virole).map((ligne) => (
        <p key={ligne}>{ligne}</p>
      ))}
      signaler={props.signaler}
      rendu={props.rendu}
      nouveau={props.nouveau}
    />
  )
}
