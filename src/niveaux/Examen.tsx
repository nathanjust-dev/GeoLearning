import { useContext, useState, type ReactNode } from 'react'
import { Entete } from '../dessin/Entete'
import { Feuille, type Donnees, type Etiquette } from '../dessin/Feuille'
import { useDessin } from '../dessin/useDessin'
import type { Trait } from '../geometrie/traits'
import { ecrireDuree, type Critere } from './correction'
import { Modele, type FigureModele } from './Modele'
import type { ProprietesExamen } from './types'

const compter = (criteres: Critere[]) => criteres.filter((c) => c.etat === 'juste').length

const ETATS = { juste: 'Juste', 'a-revoir': 'À revoir', 'non-evalue': 'Non évalué' }

/** Déroulement commun à tous les examens : règles, tracé sans aide, puis correction complète. */
export function Examen(
  props: ProprietesExamen & {
    titre: string
    enonce: ReactNode
    /** Le résultat visé, sans repère d'étape. */
    modele: FigureModele | 'virole'
    donnees: Donnees
    corriger: (traits: readonly Trait[]) => Critere[]
    solution: (traits: readonly Trait[]) => Trait[]
    /** Noms à écrire sur la figure corrigée. */
    noms?: (traits: readonly Trait[]) => Etiquette[]
    /** Réponses demandées à côté du tracé, comme un calcul. */
    reponses?: ReactNode
    explication: ReactNode
    outilsPieces?: boolean
    longueurProposee?: { texte: string }
    nouveau: () => void
  },
) {
  const { signaler } = props
  const entete = useContext(Entete)
  const dessin = useDessin()
  const [debut, setDebut] = useState<number | null>(null)
  const [bilan, setBilan] = useState<{
    criteres: Critere[]
    duree: number
    solution: Trait[]
    noms?: Etiquette[]
  } | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const [superposer, setSuperposer] = useState(true)

  if (debut === null) {
    return (
      <>
        <header>{entete}</header>
        <div className="accueil-examen">
          <h2>Examen : {props.titre}</h2>
          <ul>
            <li>Vous tracez sans aide : ni indice, ni vérification.</li>
            <li>« Annuler », « Ajuster » et « Effacer » restent disponibles.</li>
            <li>Le temps n’est pas limité. Il est affiché dans le bilan.</li>
            <li>La correction arrive à la fin, quand vous rendez votre tracé.</li>
          </ul>
          <button
            className="principal"
            onClick={() => {
              setDebut(Date.now())
              signaler(true)
            }}
          >
            Commencer l’examen
          </button>
        </div>
      </>
    )
  }

  function rendre() {
    const criteres = props.corriger(dessin.traits)
    setBilan({
      criteres,
      duree: Date.now() - debut!,
      solution: props.solution(dessin.traits),
      noms: props.noms?.(dessin.traits),
    })
    signaler(false)
    props.rendu({ justes: compter(criteres), total: criteres.length })
  }

  const enAttente = dessin.arbre.lignes.length - dessin.arbre.reprise
  const justes = bilan ? compter(bilan.criteres) : 0
  const parfait = justes > 0 && justes === bilan!.criteres.length
  return (
    <Feuille
      donnees={props.donnees}
      dessin={dessin}
      outilsPieces={props.outilsPieces}
      longueurProposee={props.longueurProposee}
      verrouillee={bilan !== null}
      correction={bilan && superposer && !parfait ? bilan.solution : undefined}
      reussite={bilan && superposer && parfait ? bilan.solution : undefined}
      etiquettes={bilan?.noms}
      reperes={bilan?.criteres.flatMap((c) => c.reperes)}
      nomsNeutres
    >
      <h2>Examen : {props.titre}</h2>
      {props.enonce}

      {!bilan && (
        <>
          <Modele modele={props.modele} />
          {props.reponses}
          <div className="rendre">
            {confirmer ? (
              <>
                <p>Rendre votre tracé ? Vous ne pourrez plus le modifier.</p>
                {enAttente > 0 && (
                  <p className="erreur">
                    {enAttente > 1 ? `${enAttente} traits sont` : 'Un trait est'} en attente sous la barre de reprise et
                    ne {enAttente > 1 ? 'compteront' : 'comptera'} pas.
                  </p>
                )}
                <button className="principal" onClick={rendre}>
                  Rendre et corriger
                </button>{' '}
                <button onClick={() => setConfirmer(false)}>Continuer le tracé</button>
              </>
            ) : (
              <button className="principal" onClick={() => setConfirmer(true)}>
                Terminer l’examen
              </button>
            )}
          </div>
        </>
      )}

      {bilan && (
        <section className="bilan">
          <h3>Bilan</h3>
          <p role="status">
            <strong>
              {justes} {justes > 1 ? 'critères justes' : 'critère juste'} sur {bilan.criteres.length}.
            </strong>{' '}
            Temps passé : {ecrireDuree(bilan.duree)}.
          </p>
          <ul>
            {bilan.criteres.map((c) => (
              <li key={c.nom} className={`critere critere-${c.etat}`}>
                <strong>
                  {c.nom} : {ETATS[c.etat].toLowerCase()}
                </strong>
                <p>{c.message}</p>
              </li>
            ))}
          </ul>
          <h3>Correction</h3>
          {props.explication}
          <label className="case">
            <input type="checkbox" checked={superposer} onChange={(e) => setSuperposer(e.target.checked)} />
            {parfait ? 'Mettre la figure en couleur' : 'Afficher le tracé correct, en vert'}
          </label>
          <button className="principal" onClick={props.nouveau}>
            Nouvel examen
          </button>
        </section>
      )}
    </Feuille>
  )
}
