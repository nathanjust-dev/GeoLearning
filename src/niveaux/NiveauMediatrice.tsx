import { useMemo, useRef, useState } from 'react'
import { Feuille } from '../dessin/Feuille'
import { useDessin } from '../dessin/useDessin'
import type { Trait } from '../geometrie/traits'
import { DemonstrationMediatrice } from './DemonstrationMediatrice'
import { Indices } from './Indices'
import { creerMediatrice, segmentDeDepart } from './mediatrice'
import { verifierExercice, type Bilan, type ProprietesNiveau } from './types'

interface Verification {
  bilan: Bilan
  traits: readonly Trait[]
  /** Vrai si cette vérification vient de valider une étape de plus. */
  progres: boolean
}

export function NiveauMediatrice({ termine }: ProprietesNiveau) {
  const [essai, setEssai] = useState(0)
  return <Essai key={essai} essai={essai} termine={termine} recommencer={() => setEssai((n) => n + 1)} />
}

function Essai({ essai, termine, recommencer }: ProprietesNiveau & { essai: number; recommencer: () => void }) {
  const exercice = useMemo(() => creerMediatrice(...segmentDeDepart(essai)), [essai])
  const dessin = useDessin()
  /** Un essai ne compte qu'une fois dans la progression, même s'il est vérifié à nouveau. */
  const compte = useRef(false)
  const [verification, setVerification] = useState<Verification | null>(null)

  const faites = verification?.bilan.faites ?? 0
  const reussi = faites === exercice.etapes.length
  const etape = exercice.etapes[faites]
  // Le message disparaît dès que l'élève modifie son dessin.
  const actuelle = verification?.traits === dessin.traits ? verification : null
  const erreur = actuelle && !actuelle.progres ? actuelle.bilan.erreur : null

  function verifier() {
    const bilan = verifierExercice(exercice.etapes, dessin.traits)
    setVerification({ bilan, traits: dessin.traits, progres: bilan.faites > faites })
    if (bilan.faites === exercice.etapes.length && !compte.current) {
      compte.current = true
      termine()
    }
  }

  return (
    <div className="niveau">
      <aside className="panneau">
        <h2>La médiatrice d’un segment</h2>
        <p>
          La médiatrice de AB est la droite dont tous les points sont à la même distance de A et de B.
          Construisez-la à la règle et au compas, sans rien mesurer.
        </p>

        <ol className="etapes">
          {exercice.etapes.map((e, i) => (
            <li key={e.titre} aria-current={i === faites ? 'step' : undefined}>
              {e.titre}
              {i < faites && <span className="fait"> : réussi</span>}
            </li>
          ))}
        </ol>

        {etape && (
          <>
            <p className="objectif">{etape.consigne}</p>
            <button className="principal" onClick={verifier}>
              Vérifier
            </button>
          </>
        )}

        <div role="status">
          {actuelle?.progres && !reussi && <p className="reussite">Étape réussie. Passez à la suivante.</p>}
          {erreur && <p className="erreur">{erreur.message}</p>}
          {reussi && (
            <div className="reussite">
              <p>
                <strong>C’est juste.</strong> Vos deux croisements sont chacun à la même distance de A et
                de B. Une seule droite passe par les deux : la médiatrice.
              </p>
              <p>
                Elle coupe AB en son milieu et à angle droit. Vous savez donc maintenant trouver un milieu
                et tracer un angle droit sans équerre ni mesure.
              </p>
            </div>
          )}
        </div>
        {reussi && (
          <button className="principal" onClick={recommencer}>
            Recommencer avec un autre segment
          </button>
        )}

        {etape && (
          <Indices
            key={faites}
            question={etape.question}
            methode={etape.methode}
            boutonExemple="Voir le geste sur un autre segment"
            exemple={<DemonstrationMediatrice etape={faites} />}
          />
        )}
      </aside>

      <Feuille donnees={exercice.donnees} dessin={dessin} reperes={erreur?.reperes} />
    </div>
  )
}
