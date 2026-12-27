import { useState } from 'react'
import { Examen } from './Examen'
import { corrigerMediatrice, solutionMediatrice } from './correction'
import { creerMediatrice, segmentDeDepart } from './mediatrice'

export function ExamenMediatrice({ signaler }: { signaler: (enCours: boolean) => void }) {
  const [essai, setEssai] = useState(1)
  return <Epreuve key={essai} essai={essai} signaler={signaler} nouveau={() => setEssai((n) => n + 1)} />
}

function Epreuve(props: { essai: number; signaler: (enCours: boolean) => void; nouveau: () => void }) {
  const [{ a, b, donnees }] = useState(() => {
    const [a, b] = segmentDeDepart(props.essai)
    return { a, b, donnees: creerMediatrice(a, b).donnees }
  })
  return (
    <Examen
      titre="la médiatrice d’un segment"
      enonce={
        <p>
          Construisez la médiatrice de AB à la règle et au compas. Laissez vos constructions visibles et
          tracez la médiatrice en trait fort, de part et d’autre de AB.
        </p>
      }
      donnees={donnees}
      corriger={(traits) => corrigerMediatrice(traits, a, b)}
      solution={() => solutionMediatrice(a, b)}
      explication={
        <p>
          Deux arcs de même ouverture, depuis A et depuis B, se croisent en deux points. La médiatrice est
          la droite qui passe par ces deux points.
        </p>
      }
      signaler={props.signaler}
      nouveau={props.nouveau}
    />
  )
}
