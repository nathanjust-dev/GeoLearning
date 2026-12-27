import { useState } from 'react'
import { MODELE_MEDIATRICE } from './DemonstrationMediatrice'
import { Examen } from './Examen'
import { corrigerMediatrice } from './correction'
import { creerMediatrice, segmentDeDepart, solutionMediatrice } from './mediatrice'
import type { ProprietesExamen } from './types'

export function ExamenMediatrice(props: ProprietesExamen) {
  const [essai, setEssai] = useState(1)
  return <Epreuve key={essai} {...props} essai={essai} nouveau={() => setEssai((n) => n + 1)} />
}

function Epreuve(props: ProprietesExamen & { essai: number; nouveau: () => void }) {
  const [{ a, b, donnees }] = useState(() => {
    const [a, b] = segmentDeDepart(props.essai)
    return { a, b, donnees: creerMediatrice(a, b).donnees }
  })
  return (
    <Examen
      titre="la médiatrice d’un segment"
      enonce={
        <p>
          Construisez la médiatrice de AB à la règle et au compas. Laissez vos constructions visibles. La
          droite doit traverser AB.
        </p>
      }
      modele={MODELE_MEDIATRICE}
      donnees={donnees}
      corriger={(traits) => corrigerMediatrice(traits, a, b)}
      solution={() => solutionMediatrice(a, b)}
      explication={
        <p>
          Deux arcs de même rayon, depuis A et depuis B, se croisent en deux points. La médiatrice est
          la droite qui passe par ces deux points.
        </p>
      }
      signaler={props.signaler}
      rendu={props.rendu}
      nouveau={props.nouveau}
    />
  )
}
