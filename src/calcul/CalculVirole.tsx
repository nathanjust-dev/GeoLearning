import { useState, type FormEvent, type ReactNode } from 'react'
import { controler, type Controle } from './calcul'
import { diametreMoyen, erreursDiametre, erreursLongueur, longueurDeveloppee, type Virole } from './virole'

/** L'aide diminue d'un essai à l'autre (décision D16). */
export type Aide = 'expliquee' | 'a-completer' | 'seul'

/** Fait trouver et calculer la longueur développée, au moment où elle sert (décision D6). */
export function CalculVirole({
  virole,
  aide,
  termine,
}: {
  virole: Virole
  aide: Aide
  termine?: () => void
}) {
  const [etape, setEtape] = useState(0)
  const avancer = () => setEtape((n) => n + 1)
  const contenu = [
    ...(aide === 'expliquee'
      ? [
          <Choix
            key="q"
            question="Quand on cintre la tôle, quel diamètre correspond à la longueur de la tôle à plat ?"
            reponses={[
              { texte: 'Le diamètre extérieur', erreur: 'À l’extérieur, la tôle s’allonge au cintrage.' },
              { texte: 'Le diamètre intérieur', erreur: 'À l’intérieur, la tôle se raccourcit au cintrage.' },
              { texte: 'Le diamètre au milieu de l’épaisseur' },
            ]}
            reussi={avancer}
          />,
          <Question
            key="d"
            titre="Diamètre moyen"
            controle={(s) => controler(s, diametreMoyen(virole), erreursDiametre(virole))}
            reussi={avancer}
          >
            <p>
              Au milieu de l’épaisseur, la tôle ne s’allonge pas et ne se raccourcit pas : c’est la{' '}
              <strong>fibre neutre</strong>. Son diamètre est le diamètre moyen.
            </p>
            <p className="formule">Ø moyen = Ø extérieur − épaisseur</p>
          </Question>,
        ]
      : []),
    ...(aide === 'a-completer'
      ? [
          <Choix
            key="c1"
            question="Complétez : Ø moyen = Ø extérieur − …"
            reponses={[
              { texte: 'la hauteur', erreur: 'La hauteur ne change pas le diamètre.' },
              { texte: 'l’épaisseur' },
              { texte: 'deux fois l’épaisseur', erreur: 'Cela donne le diamètre intérieur.' },
            ]}
            reussi={avancer}
          />,
          <Choix
            key="c2"
            question="Complétez : longueur développée = π × …"
            reponses={[
              { texte: 'Ø extérieur', erreur: 'L’extérieur s’allonge au cintrage.' },
              { texte: 'le rayon moyen', erreur: 'Le tour d’un cercle vaut π fois son diamètre, pas son rayon.' },
              { texte: 'Ø moyen' },
            ]}
            reussi={avancer}
          />,
        ]
      : []),
    <Question
      key="l"
      titre="Longueur développée"
      controle={(s) => controler(s, longueurDeveloppee(virole), erreursLongueur(virole))}
      reussi={termine ?? avancer}
    >
      {aide === 'expliquee' && (
        <>
          <p>
            Déroulée à plat, la virole est un rectangle. Sa longueur est le tour du cercle moyen. Le jeu
            de soudage est négligé.
          </p>
          <p className="formule">Longueur développée = π × Ø moyen</p>
        </>
      )}
    </Question>,
    <p key="fin" className="reussite">
      <strong>C’est juste.</strong> Écrivez maintenant cette longueur dans la case « Longueur » au-dessus
      de la feuille, puis reportez-la à la règle ou au compas.
    </p>,
  ]
  return <section className="calcul-guide">{contenu[etape]}</section>
}

function Question(props: {
  titre: string
  controle: (saisie: string) => Controle
  reussi: () => void
  children?: ReactNode
}) {
  const [saisie, setSaisie] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  function valider(e: FormEvent) {
    e.preventDefault()
    const r = props.controle(saisie)
    if (r.juste) props.reussi()
    else setErreur(r.message)
  }
  return (
    <form onSubmit={valider}>
      <h3>{props.titre}</h3>
      {props.children}
      <div className="reponse">
        <input
          aria-label={props.titre}
          inputMode="decimal"
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value)
            setErreur(null)
          }}
        />
        mm
        <button className="principal">Valider</button>
      </div>
      <div role="status">{erreur && <p className="erreur">{erreur}</p>}</div>
    </form>
  )
}

function Choix(props: {
  question: string
  reponses: { texte: string; erreur?: string }[]
  reussi: () => void
}) {
  const [erreur, setErreur] = useState<string | null>(null)
  return (
    <div>
      <p className="objectif">{props.question}</p>
      <div className="choix">
        {props.reponses.map((r) => (
          <button key={r.texte} onClick={() => (r.erreur ? setErreur(r.erreur) : props.reussi())}>
            {r.texte}
          </button>
        ))}
      </div>
      <div role="status">{erreur && <p className="erreur">{erreur}</p>}</div>
    </div>
  )
}
