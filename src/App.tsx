import { useCallback, useRef, useState } from 'react'
import { BoutonIcone } from './dessin/Icone'
import { Menu } from './Menu'
import type { Niveau } from './parcours'
import { ajouterApprentissage, ajouterExamen, examenOuvert, suiviDe, useProgression } from './progression'

export function App() {
  const [ecran, setEcran] = useState<{ niveau: Niveau; examen: boolean } | null>(null)
  const { progression, disponible, modifier, effacer } = useProgression()
  const [rayon, setRayon] = useState<[number, number]>([0, 0])
  /** Oublié à la fermeture de la page, pour ne pas laisser tout ouvert à l'élève suivant. */
  const [professeur, setProfesseur] = useState(false)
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

  if (!ecran) {
    return (
      <main className="sombre">
        <Menu
          progression={progression}
          enregistrable={disponible}
          professeur={professeur}
          changerProfesseur={setProfesseur}
          rayon={rayon}
          changerRayon={setRayon}
          ouvrir={(niveau, examen) => aller({ niveau, examen })}
          effacer={() => {
            if (window.confirm('Effacer toute la progression de cet ordinateur ? C’est définitif.')) effacer()
          }}
        />
      </main>
    )
  }
  const examenFerme = !professeur && !examenOuvert(suiviDe(progression, ecran.niveau.id))
  return (
    <main>
      <header>
        <BoutonIcone icone="menu" nom="Menu" onClick={() => aller(null)} />
        <strong>{ecran.niveau.nom}</strong>
        <nav aria-label="Mode">
          <button aria-pressed={!ecran.examen} onClick={() => aller({ ...ecran, examen: false })}>
            Apprentissage
          </button>
          <button
            aria-pressed={ecran.examen}
            disabled={examenFerme}
            title={examenFerme ? 'Terminez d’abord l’apprentissage' : undefined}
            onClick={() => aller({ ...ecran, examen: true })}
          >
            Examen
          </button>
        </nav>
      </header>
      {ecran.examen ? (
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
