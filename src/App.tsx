import { useCallback, useRef, useState } from 'react'
import { ExamenMediatrice } from './niveaux/ExamenMediatrice'
import { ExamenVirole } from './niveaux/ExamenVirole'
import { NiveauMediatrice } from './niveaux/NiveauMediatrice'
import { NiveauVirole } from './niveaux/NiveauVirole'

/** Choix provisoire, en attendant le vrai menu (étape 8). */
const NIVEAUX = [
  { nom: 'Médiatrice', Apprentissage: NiveauMediatrice, Examen: ExamenMediatrice },
  { nom: 'Virole droite', Apprentissage: NiveauVirole, Examen: ExamenVirole },
]

export function App() {
  const [ecran, setEcran] = useState({ niveau: 0, examen: false })
  const examenEnCours = useRef(false)
  const signaler = useCallback((enCours: boolean) => {
    examenEnCours.current = enCours
  }, [])

  function aller(suivant: typeof ecran) {
    if (suivant.niveau === ecran.niveau && suivant.examen === ecran.examen) return
    if (examenEnCours.current && !window.confirm('Quitter l’examen ? Votre tracé sera perdu.')) return
    examenEnCours.current = false
    setEcran(suivant)
  }

  const { Apprentissage, Examen } = NIVEAUX[ecran.niveau]!
  return (
    <main>
      <header>
        <h1>GeoLearning</h1>
        <nav aria-label="Mode">
          {[false, true].map((examen) => (
            <button
              key={String(examen)}
              aria-pressed={ecran.examen === examen}
              onClick={() => aller({ ...ecran, examen })}
            >
              {examen ? 'Examen' : 'Apprentissage'}
            </button>
          ))}
        </nav>
        <nav aria-label="Niveaux">
          {NIVEAUX.map((n, niveau) => (
            <button key={n.nom} aria-pressed={niveau === ecran.niveau} onClick={() => aller({ ...ecran, niveau })}>
              {n.nom}
            </button>
          ))}
        </nav>
      </header>
      {ecran.examen ? <Examen signaler={signaler} /> : <Apprentissage />}
    </main>
  )
}
