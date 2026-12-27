import { useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Feuille } from '../dessin/Feuille'
import { useDessin } from '../dessin/useDessin'
import type { Trait } from '../geometrie/traits'
import { Indices } from './Indices'
import { Reponse } from './Reponse'
import { Modele, type FigureModele } from './Modele'
import { verifierExercice, type Bilan, type Exercice, type ProprietesNiveau } from './types'

interface Verification {
  bilan: Bilan
  traits: readonly Trait[]
  /** Vrai si cette vérification vient de valider une étape de plus. */
  progres: boolean
}

/** Ce qui change d'un niveau de géométrie à l'autre. */
export interface Contenu {
  titre: string
  intro: ReactNode
  /** Figure fixe au premier essai (0), puis nouvelle à chaque fois (décision D25). */
  creer: (essai: number) => Exercice
  conclusion: ReactNode
  recommencer: string
  Exemple: ComponentType<{ etape: number }>
  boutonExemple: string
  modele: FigureModele
  /** Équerre, mesure et longueur imposée, absentes de la géométrie de base (D13 et D14). */
  outilsPieces?: boolean
}

/** Déroulement commun aux niveaux de géométrie en apprentissage. */
export function NiveauGeometrie({ termine, contenu }: ProprietesNiveau & { contenu: Contenu }) {
  const [essai, setEssai] = useState(0)
  return (
    <Essai key={essai} essai={essai} contenu={contenu} termine={termine} recommencer={() => setEssai((n) => n + 1)} />
  )
}

function Essai(props: ProprietesNiveau & { essai: number; contenu: Contenu; recommencer: () => void }) {
  const { essai, contenu, termine, recommencer } = props
  const exercice = useMemo(() => contenu.creer(essai), [contenu, essai])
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
    <Feuille
      donnees={exercice.donnees}
      dessin={dessin}
      reperes={erreur?.reperes}
      reussite={reussi && actuelle ? exercice.resultat(dessin.traits) : undefined}
      outilsPieces={contenu.outilsPieces}
      verifier={etape && verifier}
    >
      <h2>{contenu.titre}</h2>
      <p>{contenu.intro}</p>
      {exercice.precision && <p className="precision">{exercice.precision}</p>}
      <Modele modele={contenu.modele} etape={faites} />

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

      <Reponse a={verification}>
        {actuelle?.progres && !reussi && <p className="reussite">Étape réussie. Passez à la suivante.</p>}
        {erreur && <p className="erreur">{erreur.message}</p>}
        {reussi && (
          <div className="reussite">
            <p>
              <strong>C’est juste.</strong>
            </p>
            {contenu.conclusion}
            {exercice.remarque && <p>{exercice.remarque}</p>}
          </div>
        )}
      </Reponse>
      {reussi && (
        <button className="principal" onClick={recommencer}>
          {contenu.recommencer}
        </button>
      )}

      {etape && (
        <Indices
          key={faites}
          question={etape.question}
          methode={etape.methode}
          boutonExemple={contenu.boutonExemple}
          exemple={<contenu.Exemple etape={faites} />}
        />
      )}
    </Feuille>
  )
}
