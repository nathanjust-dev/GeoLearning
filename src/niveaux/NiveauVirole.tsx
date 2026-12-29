import { useMemo, useRef, useState } from 'react'
import { ecrireNombre } from '../calcul/calcul'
import { CalculVirole, type Aide } from '../calcul/CalculVirole'
import { LectureCotes, cotesVirole } from '../calcul/LectureCotes'
import { longueurDeveloppee, type Virole } from '../calcul/virole'
import { Feuille, type Etiquette } from '../dessin/Feuille'
import { useDessin } from '../dessin/useDessin'
import type { Trait } from '../geometrie/traits'
import { DemonstrationVirole } from './DemonstrationVirole'
import {
  TOLERANCE,
  analyser,
  cibleDe,
  etapesVirole,
  feuilleVirole,
  nommerCoins,
  viroleDeDepart,
  type Depart,
  type Mesures,
} from './developpeVirole'
import { solutionVirole } from './correction'
import { Indices } from './Indices'
import { Reponse } from './Reponse'
import { Modele } from './Modele'
import { verifierExercice, type Bilan, type ProprietesNiveau } from './types'

/** Étapes faites dans le panneau, avant de tracer. */
export const PREPARATION = ['Lire les cotes', 'Calculer la longueur']
const ETAPE_DIAGONALES = 5
export const AIDES: Aide[] = ['expliquee', 'a-completer', 'seul']
const SANS_MESURE: Mesures = { ac: '', bd: '', passe: false }

interface Verification {
  bilan: Bilan
  traits: readonly Trait[]
  mesures: Mesures
  progres: boolean
}

export function NiveauVirole({ termine }: ProprietesNiveau) {
  const [essai, setEssai] = useState(0)
  return <Essai key={essai} essai={essai} termine={termine} recommencer={() => setEssai((n) => n + 1)} />
}

function Essai({ essai, termine, recommencer }: ProprietesNiveau & { essai: number; recommencer: () => void }) {
  const { virole, donnees, depart } = useMemo(() => {
    const virole = viroleDeDepart(essai)
    return { virole, ...feuilleVirole(virole) }
  }, [essai])
  const dessin = useDessin()
  /** Un essai ne compte qu'une fois dans la progression, même s'il est vérifié à nouveau. */
  const compte = useRef(false)
  const [longueurProposee, setLongueurProposee] = useState<{ texte: string }>()
  const [preparees, setPreparees] = useState(0)
  const [mesures, setMesures] = useState(SANS_MESURE)
  const [verification, setVerification] = useState<Verification | null>(null)

  const etapes = etapesVirole(virole, depart, mesures)
  const pret = preparees === PREPARATION.length
  const tracees = verification?.bilan.faites ?? 0
  const faites = preparees + tracees
  const reussi = pret && tracees === etapes.length
  const etape = pret ? etapes[tracees] : undefined
  const actuelle =
    verification?.traits === dessin.traits && verification.mesures === mesures ? verification : null
  const erreur = actuelle && !actuelle.progres ? actuelle.bilan.erreur : null
  const etiquettes = useMemo(
    () => nommer(dessin.traits, virole, depart, tracees),
    [dessin.traits, virole, depart, tracees],
  )

  function verifier(m = mesures) {
    const bilan = verifierExercice(etapesVirole(virole, depart, m), dessin.traits)
    setVerification({ bilan, traits: dessin.traits, mesures: m, progres: bilan.faites > tracees })
    if (bilan.faites === etapes.length && !compte.current) {
      compte.current = true
      termine()
    }
  }

  /** Le contrôle des diagonales est facultatif (décision D64). */
  function passerDiagonales() {
    const m = { ...mesures, passe: true }
    setMesures(m)
    verifier(m)
  }

  return (
    <Feuille donnees={donnees}
        dessin={dessin}
        reperes={erreur?.reperes}
        etiquettes={etiquettes}
        reussite={reussi && actuelle ? solutionVirole(dessin.traits, virole, depart) : undefined}
        outilsPieces
        longueurProposee={longueurProposee} verifier={etape && (() => verifier())}>
      <h2>Virole droite</h2>
      <p>
        Tracez le développé de cette virole en tôle. Les vues sont à l’échelle, les cotes en
        millimètres. Tolérance : ± {TOLERANCE} mm. Le jeu de soudage est négligé.
      </p>
      <Modele modele="virole" />

      <ol className="etapes">
        {[...PREPARATION, ...etapes.map((e) => e.titre)].map((titre, i) => (
          <li key={titre} aria-current={i === faites ? 'step' : undefined}>
            {titre}
            {i < faites && (
              <span className="fait"> : {i === ETAPE_DIAGONALES && mesures.passe ? 'passé' : 'réussi'}</span>
            )}
          </li>
        ))}
      </ol>

      {preparees === 0 && <LectureCotes cotes={cotesVirole(virole)} termine={() => setPreparees(1)} />}
      {preparees === 1 && (
        <CalculVirole
          virole={virole}
          aide={AIDES[Math.min(essai, AIDES.length - 1)]!}
          termine={() => {
            setPreparees(2)
            setLongueurProposee({ texte: ecrireNombre(longueurDeveloppee(virole), 1) })
          }}
        />
      )}
      {pret && !reussi && (
        <p>
          Longueur développée calculée :{' '}
          <strong>{ecrireNombre(longueurDeveloppee(virole), 1)} mm</strong>
        </p>
      )}

      {etape && (
        <>
          <p className="objectif">{etape.consigne}</p>
          {faites === ETAPE_DIAGONALES && (
            <p>
              Ici, l’équerre donne un angle droit exact. Sur une vraie tôle, elle peut bouger : deux
              diagonales inégales révèlent un tracé qui n’est pas d’équerre.
            </p>
          )}
          {faites === ETAPE_DIAGONALES && (
            <div className="champs">
              <label>
                <span>AC (si mesurée)</span>
                <input
                  inputMode="decimal"
                  value={mesures.ac}
                  onChange={(e) => setMesures({ ...mesures, ac: e.target.value })}
                />
                <span>mm</span>
              </label>
              <label>
                <span>BD (si mesurée)</span>
                <input
                  inputMode="decimal"
                  value={mesures.bd}
                  onChange={(e) => setMesures({ ...mesures, bd: e.target.value })}
                />
                <span>mm</span>
              </label>
            </div>
          )}
          <button className="principal" onClick={() => verifier()}>
            Vérifier
          </button>{' '}
          {faites === ETAPE_DIAGONALES && <button onClick={passerDiagonales}>Passer ce contrôle</button>}
        </>
      )}

      <Reponse a={verification}>
        {pret && !verification && (
          <p className="reussite">Calcul juste. La longueur est déjà dans la case « Longueur ». Passez au tracé, à partir du point A.</p>
        )}
        {actuelle?.progres && !reussi && (
          <p className="reussite">Étape réussie. Passez à la suivante.</p>
        )}
        {erreur && <p className="erreur">{erreur.message}</p>}
        {reussi && (
          <div className="reussite">
            {!mesures.passe && <p>Les diagonales sont égales : le rectangle est bien d’équerre.</p>}
            <p>
              <strong>C’est juste.</strong> Le développé de la virole est un rectangle : sa longueur
              est le tour mesuré au milieu de l’épaisseur, sa largeur est la hauteur de la virole.
            </p>
            <p>Une fois cintrée, les côtés DA et BC se rejoignent : c’est là que l’on soude.</p>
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
          boutonExemple="Voir le geste sur un autre rectangle"
          exemple={<DemonstrationVirole key={tracees} etape={tracees} />}
        />
      )}
    </Feuille>
  )
}

/** Indices des deux premières étapes, communs aux viroles. */
export const AIDES_PREPARATION = [
  {
    question: 'Que touchent les deux flèches de chaque cote ?',
    methode:
      'Une cote donne la distance entre les deux traits que touchent ses flèches. Le signe Ø annonce un diamètre ; « ép. » annonce l’épaisseur de la tôle.',
    exemple: (
      <p>
        Exemple : sur un tube coté « Ø 84 », « 60 » et « ép. 4 », le diamètre extérieur est 84, la
        hauteur 60 et l’épaisseur 4.
      </p>
    ),
  },
  {
    question: 'Quelle partie de la tôle garde la même longueur quand on la cintre ?',
    methode:
      'Prenez le diamètre au milieu de l’épaisseur : le diamètre extérieur moins une épaisseur. Multipliez-le par π, puis gardez un chiffre après la virgule.',
    exemple: <p>Exemple : Ø extérieur 84, épaisseur 4. Ø moyen = 84 − 4 = 80. Longueur = π × 80 = 251,3 mm.</p>,
  },
]

/** Noms des points déjà validés, écrits à l'extérieur du rectangle. */
function nommer(traits: readonly Trait[], virole: Virole, depart: Depart, tracees: number): Etiquette[] {
  if (tracees < 1) return []
  const { bases, rectangles } = analyser(traits, cibleDe(virole), depart)
  const r = tracees >= 3 ? rectangles[0] : undefined
  const b = (r ?? bases[0])?.b
  if (!b) return []
  return nommerCoins(depart.a, b, r)
}
