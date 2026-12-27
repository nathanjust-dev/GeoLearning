import { useState } from 'react'
import { EssaiOutils } from './niveaux/EssaiOutils'
import { NiveauMediatrice } from './niveaux/NiveauMediatrice'
import { NiveauVirole } from './niveaux/NiveauVirole'

/** Choix provisoire, en attendant le vrai menu (étape 8). */
const ECRANS = [
  { nom: 'Médiatrice', Ecran: NiveauMediatrice },
  { nom: 'Virole droite', Ecran: NiveauVirole },
  { nom: 'Essai des outils des pièces', Ecran: EssaiOutils },
]

export function App() {
  const [choisi, setChoisi] = useState(0)
  const { Ecran } = ECRANS[choisi]!
  return (
    <main>
      <header>
        <h1>GeoLearning</h1>
        <p>Mode apprentissage</p>
        <nav aria-label="Écrans">
          {ECRANS.map((e, i) => (
            <button key={e.nom} aria-pressed={i === choisi} onClick={() => setChoisi(i)}>
              {e.nom}
            </button>
          ))}
        </nav>
      </header>
      <Ecran />
    </main>
  )
}
