import { useCallback, useRef, useState } from 'react'
import { Entete } from './dessin/Entete'
import { BoutonIcone } from './dessin/Icone'
import { Menu } from './Menu'
import { TOUT_OUVERT, type Niveau } from './parcours'
import { ajouterApprentissage, ajouterExamen, examenOuvert, suiviDe, useProgression } from './progression'

export function App() {
  const [ecran, setEcran] = useState<{ niveau: Niveau; examen: boolean } | null>(null)
  const { progression, disponible, modifier, effacer } = useProgression()
  const [rayon, setRayon] = useState<[number, number]>([0, 0])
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
      <main>
        <Menu
          progression={progression}
          enregistrable={disponible}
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
  const examenFerme = !TOUT_OUVERT && !examenOuvert(suiviDe(progression, ecran.niveau.id))
  const entete = (
    <>
      <BoutonIcone icone="menu" nom="Menu" onClick={() => aller(null)} />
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
    </>
  )
  return (
    <Entete.Provider value={entete}>
      <main>
        {ecran.examen ? (
          <ecran.niveau.Examen
            signaler={signaler}
            rendu={(bilan) => modifier((p) => ajouterExamen(p, ecran.niveau.id, bilan))}
          />
        ) : (
          <ecran.niveau.Apprentissage termine={() => modifier((p) => ajouterApprentissage(p, ecran.niveau.id))} />
        )}
      </main>
    </Entete.Provider>
  )
}
