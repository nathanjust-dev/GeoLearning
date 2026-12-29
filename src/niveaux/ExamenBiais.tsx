import { useState } from 'react'
import { CalculExamen, useCalculExamen } from './CalculExamen'
import { calculBiais, corrigerBiais } from './correctionBiais'
import { biaisDeDepart, feuilleBiais, numeroter, solutionBiais } from './developpeBiais'
import { TOLERANCE } from './developpeVirole'
import { Examen } from './Examen'
import { MODELE_BIAIS, SourcesBiais } from './NiveauBiais'
import type { ProprietesExamen } from './types'

export function ExamenBiais(props: ProprietesExamen) {
  const [essai, setEssai] = useState(1)
  return <Epreuve key={essai} {...props} essai={essai} nouveau={() => setEssai((n) => n + 1)} />
}

function Epreuve(props: ProprietesExamen & { essai: number; nouveau: () => void }) {
  const [{ biais, feuille }] = useState(() => {
    const biais = biaisDeDepart(props.essai)
    return { biais, feuille: feuilleBiais(biais) }
  })
  const calcul = useCalculExamen()

  return (
    <Examen
      titre="la virole coupée en biais"
      enonce={
        <p>
          Tracez le développé de cette virole en tôle, à partir de A et au-dessus de la ligne donnée. Le joint est sur
          la génératrice la plus courte. Divisez en douze et prenez les hauteurs sur la fibre neutre. Cotes en
          millimètres, tolérance ± {TOLERANCE} mm, jeu de soudage négligé. Laissez vos constructions visibles.
        </p>
      }
      modele={MODELE_BIAIS}
      donnees={feuille.donnees}
      outilsPieces
      longueurProposee={calcul.longueur}
      reponses={<CalculExamen {...calcul} />}
      corriger={(traits) => corrigerBiais(traits, biais, feuille.depart, calcul.texte)}
      solution={() => solutionBiais(biais, feuille.depart)}
      noms={() => numeroter(biais, feuille, 3)}
      explication={
        <>
          {calculBiais(biais).map((ligne) => (
            <p key={ligne}>{ligne}</p>
          ))}
          <SourcesBiais />
        </>
      }
      signaler={props.signaler}
      rendu={props.rendu}
      nouveau={props.nouveau}
    />
  )
}
