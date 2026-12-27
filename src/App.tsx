import { useCallback, useRef, useState } from 'react'
import { Menu } from './Menu'
import type { Niveau } from './parcours'
import { ajouterApprentissage, ajouterExamen, examenOuvert, suiviDe, useProgression } from './progression'

export function App() {
  const [ecran, setEcran] = useState<{ niveau: Niveau; examen: boolean } | null>(null)
  const { progression, disponible, modifier, effacer } = useProgression()
  const examenEnCours = useRef(false)
  const signaler = useCallback((enCours: boolean) => {
    examenEnCours.current = enCours
  }, [])

  function aller(suivant: typeof ecran) {
    if (suivant && ecran && suivant.examen === ecran.examen) return
    if (examenEnCours.current && !window.confirm('Quitter l’examen ? Votre tracé sera perdu.')) return
    examenEnCours.current = false
    setEcran(suivant)
  }

  return (
    <main>
      <header>
        <h1>GeoLearning</h1>
        {ecran && (
          <>
            <button onClick={() => aller(null)}>Menu</button>
            <nav aria-label="Mode">
              {[false, true].map((examen) => (
                <button
                  key={String(examen)}
                  aria-pressed={ecran.examen === examen}
                  disabled={examen && !examenOuvert(suiviDe(progression, ecran.niveau.id))}
                  title={
                    examen && !examenOuvert(suiviDe(progression, ecran.niveau.id))
                      ? 'Terminez d’abord l’apprentissage'
                      : undefined
                  }
                  onClick={() => aller({ ...ecran, examen })}
                >
                  {examen ? 'Examen' : 'Apprentissage'}
                </button>
              ))}
            </nav>
          </>
        )}
      </header>
      {!ecran ? (
        <Menu
          progression={progression}
          enregistrable={disponible}
          ouvrir={(niveau, examen) => aller({ niveau, examen })}
          effacer={() => {
            if (window.confirm('Effacer toute la progression de cet ordinateur ? C’est définitif.')) effacer()
          }}
        />
      ) : ecran.examen ? (
        <ecran.niveau.Examen
          signaler={signaler}
          rendu={(bilan) => modifier((p) => ajouterExamen(p, ecran.niveau.id, bilan))}
        />
      ) : (
        <ecran.niveau.Apprentissage
          termine={() => modifier((p) => ajouterApprentissage(p, ecran.niveau.id))}
        />
      )}
    </main>
  )
}
