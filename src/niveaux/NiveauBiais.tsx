import { useMemo, useRef, useState } from 'react'
import { ecrireNombre } from '../calcul/calcul'
import { CalculVirole } from '../calcul/CalculVirole'
import { LectureCotes, cotesVirole } from '../calcul/LectureCotes'
import { longueurDeveloppee } from '../calcul/virole'
import { Feuille } from '../dessin/Feuille'
import { useDessin } from '../dessin/useDessin'
import type { Trait } from '../geometrie/traits'
import {
  biaisDeDepart,
  constructionBiais,
  etapesBiais,
  feuilleBiais,
  numeroter,
  solutionBiais,
  viroleDe,
  type Biais,
} from './developpeBiais'
import { TOLERANCE } from './developpeVirole'
import { Exemple, type Scene } from './DemonstrationDroites'
import { Indices } from './Indices'
import { Modele, type FigureModele } from './Modele'
import { AIDES, AIDES_PREPARATION, PREPARATION } from './NiveauVirole'
import { Reponse } from './Reponse'
import { verifierExercice, type Bilan, type ProprietesNiveau } from './types'

/** Autre virole, plus petite, pour l'exemple animé et le modèle (décisions D23 et D119). */
const AUTRE: Biais = { diametreExterieur: 130, epaisseur: 4, grande: 150, petite: 60 }
const FEUILLE_AUTRE = feuilleBiais(AUTRE)
const SCENE: Scene = {
  donnees: FEUILLE_AUTRE.vues.donnes,
  points: [{ nom: 'A', position: FEUILLE_AUTRE.depart.a }],
  etapes: constructionBiais(AUTRE, FEUILLE_AUTRE),
}
/** Partie de la feuille utile à chaque étape : l'exemple est petit, il ne montre que l'endroit du geste. */
const CADRES = (() => {
  const { depart, donnees, vues } = FEUILLE_AUTRE
  const { x, y } = depart.a
  const [droite, r] = [donnees.largeur, AUTRE.diametreExterieur / 2]
  const developpe = `${x - 35} 20 ${droite - x + 35} ${y}`
  return [
    `${vues.centre.x - 1.6 * r} ${vues.centre.y - 1.3 * r} ${3.2 * r} ${2.6 * r}`,
    `${vues.centre.x - 2.3 * r} 20 ${4.6 * r} ${vues.centre.y + r}`,
    developpe,
    developpe,
    `55 20 ${droite - 55} ${y}`,
    developpe,
  ]
})()
/** La vue de face suffit à reconnaître la pièce ; la première donnée est la ligne de départ. */
export const MODELE_BIAIS: FigureModele = {
  donnees: FEUILLE_AUTRE.donnees.traits.slice(1, 5),
  points: SCENE.points,
  resultat: solutionBiais(AUTRE, FEUILLE_AUTRE.depart),
}

interface Verification {
  bilan: Bilan
  traits: readonly Trait[]
  progres: boolean
}

export function NiveauBiais({ termine }: ProprietesNiveau) {
  const [essai, setEssai] = useState(0)
  return <Essai key={essai} essai={essai} termine={termine} recommencer={() => setEssai((n) => n + 1)} />
}

function Essai({ essai, termine, recommencer }: ProprietesNiveau & { essai: number; recommencer: () => void }) {
  const { biais, feuille, etapes } = useMemo(() => {
    const biais = biaisDeDepart(essai)
    const feuille = feuilleBiais(biais)
    return { biais, feuille, etapes: etapesBiais(biais, feuille) }
  }, [essai])
  const virole = viroleDe(biais)
  const longueur = ecrireNombre(longueurDeveloppee(virole), 1)
  const dessin = useDessin()
  /** Un essai ne compte qu'une fois dans la progression, même s'il est vérifié à nouveau. */
  const compte = useRef(false)
  const [longueurProposee, setLongueurProposee] = useState<{ texte: string }>()
  const [preparees, setPreparees] = useState(0)
  const [verification, setVerification] = useState<Verification | null>(null)

  const pret = preparees === PREPARATION.length
  const tracees = verification?.bilan.faites ?? 0
  const faites = preparees + tracees
  const reussi = pret && tracees === etapes.length
  const etape = pret ? etapes[tracees] : undefined
  // Le message disparaît dès que l'élève modifie son dessin.
  const actuelle = verification?.traits === dessin.traits ? verification : null
  const erreur = actuelle && !actuelle.progres ? actuelle.bilan.erreur : null
  const etiquettes = useMemo(() => numeroter(biais, feuille, tracees), [biais, feuille, tracees])

  function verifier() {
    const bilan = verifierExercice(etapes, dessin.traits)
    setVerification({ bilan, traits: dessin.traits, progres: bilan.faites > tracees })
    if (bilan.faites === etapes.length && !compte.current) {
      compte.current = true
      termine()
    }
  }

  return (
    <Feuille
      donnees={feuille.donnees}
      dessin={dessin}
      reperes={erreur?.reperes}
      etiquettes={etiquettes}
      reussite={reussi && actuelle ? solutionBiais(biais, feuille.depart) : undefined}
      outilsPieces
      longueurProposee={longueurProposee}
      verifier={etape && verifier}
    >
      <h2>Virole coupée en biais</h2>
      <p>
        Tracez le développé de cette virole en tôle, en face de la vue. Le joint de soudure est sur la génératrice la
        plus courte : la soudure est plus courte aussi. Cotes en millimètres, tolérance ± {TOLERANCE} mm, jeu de soudage
        négligé.
      </p>
      <Modele modele={MODELE_BIAIS} />

      <ol className="etapes">
        {[...PREPARATION, ...etapes.map((e) => e.titre)].map((titre, i) => (
          <li key={titre} aria-current={i === faites ? 'step' : undefined}>
            {titre}
            {i < faites && <span className="fait"> : réussi</span>}
          </li>
        ))}
      </ol>

      {preparees === 0 && (
        <LectureCotes
          cotes={[
            ...cotesVirole(virole).slice(0, 2),
            { cle: 'grande', nom: 'Grande hauteur', valeur: biais.grande },
            { cle: 'petite', nom: 'Petite hauteur', valeur: biais.petite },
          ]}
          termine={() => setPreparees(1)}
        />
      )}
      {preparees === 1 && (
        <CalculVirole
          virole={virole}
          aide={AIDES[Math.min(essai, AIDES.length - 1)]!}
          aPlat="la virole a une base droite et un bord en courbe"
          termine={() => {
            setPreparees(2)
            setLongueurProposee({ texte: longueur })
          }}
        />
      )}
      {pret && !reussi && (
        <p>
          Longueur développée calculée : <strong>{longueur} mm</strong>
        </p>
      )}

      {etape && (
        <>
          <p className="objectif">{etape.consigne}</p>
          <button className="principal" onClick={verifier}>
            Vérifier
          </button>
        </>
      )}

      <Reponse a={verification}>
        {pret && !verification && (
          <p className="reussite">Calcul juste. Passez au tracé, en commençant par la vue de dessus.</p>
        )}
        {actuelle?.progres && !reussi && <p className="reussite">Étape réussie. Passez à la suivante.</p>}
        {erreur && <p className="erreur">{erreur.message}</p>}
        {reussi && (
          <div className="reussite">
            <p>
              <strong>C’est juste.</strong> Chaque point de la courbe donne la hauteur d’une génératrice. Une fois la
              tôle cintrée, la courbe redevient une coupe plane.
            </p>
            <SourcesBiais />
          </div>
        )}
      </Reponse>
      {reussi && (
        <button className="principal" onClick={recommencer}>
          Recommencer avec d’autres cotes
        </button>
      )}

      {!pret && (
        <Indices
          key={preparees}
          {...AIDES_PREPARATION[preparees]!}
          boutonExemple="Voir un exemple avec d’autres cotes"
        />
      )}
      {etape && (
        <Indices
          key={faites}
          question={etape.question}
          methode={etape.methode}
          boutonExemple="Voir le geste sur une autre virole"
          exemple={<Exemple key={tracees} scene={{ ...SCENE, cadre: CADRES[tracees] }} etape={tracees} />}
        />
      )}
    </Feuille>
  )
}

/** Origine de la méthode, et ce qui n'en vient pas. */
export function SourcesBiais() {
  return (
    <p className="source">
      Sources : Wikilivres, « Cylindre droit » ; Longfield, Sheet Metal Drafting, article 25 ; Kittredge, problèmes 31
      et 38. Elles ne tiennent pas compte de l’épaisseur : prendre les hauteurs sur la fibre neutre est une déduction, à
      confirmer par un professeur.
    </p>
  )
}
