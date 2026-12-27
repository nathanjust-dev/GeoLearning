import { useState, type FormEvent } from 'react'
import { CODE_PROFESSEUR, PARCOURS, estPret, niveauxPrets, type Fiche, type Niveau } from './parcours'
import { blocOuvert, estReussi, examenOuvert, suiviDe, type Progression, type Suivi } from './progression'
import { Vignette } from './Vignette'

const BLOCS = PARCOURS.map((m) => ({ niveaux: niveauxPrets(m) }))

/** Bibliothèque du parcours : modules et sous-modules à gauche, niveaux à droite (décision D81). */
export function Menu(props: {
  progression: Progression
  enregistrable: boolean
  professeur: boolean
  changerProfesseur: (ouvert: boolean) => void
  /** Sous-module affiché : rang du module, puis rang du sous-module. */
  rayon: readonly [number, number]
  changerRayon: (rayon: [number, number]) => void
  ouvrir: (niveau: Niveau, examen: boolean) => void
  effacer: () => void
}) {
  const { progression, professeur, rayon } = props
  const module = PARCOURS[rayon[0]]!
  const sousModule = module.sousModules[rayon[1]]!
  const ouvert = (rang: number) => professeur || blocOuvert(BLOCS, rang, progression)

  return (
    <div className="menu">
      <nav aria-label="Modules">
        <h1>GeoLearning</h1>
        {PARCOURS.map((m, i) => (
          <section key={m.nom} aria-label={m.nom}>
            <h2>
              {m.nom}
              {!ouvert(i) && <span>fermé</span>}
            </h2>
            {m.sousModules.map((s, j) => {
              const prets = s.niveaux.filter(estPret)
              const reussis = prets.filter((n) => estReussi(suiviDe(progression, n.id))).length
              return (
                <button
                  key={s.nom}
                  aria-pressed={i === rayon[0] && j === rayon[1]}
                  onClick={() => props.changerRayon([i, j])}
                >
                  {s.nom}
                  <span>{prets.length === 0 ? 'bientôt' : `${reussis} / ${prets.length}`}</span>
                </button>
              )
            })}
          </section>
        ))}
        <div className="pied">
          <AccesProfesseur ouvert={professeur} changer={props.changerProfesseur} />
          {Object.keys(progression).length > 0 && (
            <button onClick={props.effacer}>Effacer la progression</button>
          )}
        </div>
      </nav>

      <div className="rayon">
        <h2>{sousModule.nom}</h2>
        <p>{module.description}</p>
        {!ouvert(rayon[0]) && (
          <p className="avis">
            Les pièces s’ouvrent quand les niveaux indispensables de la géométrie de base sont réussis.
          </p>
        )}
        {!props.enregistrable && (
          <p className="avis" role="alert">
            Ce navigateur refuse d’enregistrer la progression : elle sera perdue à la fermeture de la page.
          </p>
        )}
        <ul>
          {sousModule.niveaux.map((n) => (
            <Carte
              key={n.id}
              niveau={n}
              suivi={suiviDe(progression, n.id)}
              ouvert={ouvert(rayon[0])}
              professeur={professeur}
              ouvrir={props.ouvrir}
            />
          ))}
        </ul>
      </div>
    </div>
  )
}

function Carte(props: {
  niveau: Niveau | Fiche
  suivi: Suivi
  ouvert: boolean
  professeur: boolean
  ouvrir: (niveau: Niveau, examen: boolean) => void
}) {
  const { niveau: n, suivi, ouvert, professeur, ouvrir } = props
  const pret = estPret(n)
  const examen = professeur || examenOuvert(suivi)
  return (
    <li className={pret && ouvert ? 'carte' : 'carte carte-fermee'} data-testid={`niveau-${n.id}`}>
      <Vignette nom={n.vignette} />
      <div>
        <h3>
          {n.nom}
          {estReussi(suivi) && <span className="coche"> : réussi</span>}
        </h3>
        <p>{n.description}</p>
        {!pret ? (
          <p className="suivi">Bientôt disponible.</p>
        ) : (
          <>
            <p className="suivi">{resumer(suivi)}</p>
            {ouvert && !examen && <p className="suivi">L’examen s’ouvre quand l’apprentissage est terminé.</p>}
            <div className="agir">
              <button
                className="principal"
                disabled={!ouvert}
                aria-label={`Apprentissage, ${n.nom}`}
                onClick={() => ouvrir(n, false)}
              >
                Apprendre
              </button>
              <button disabled={!ouvert || !examen} aria-label={`Examen, ${n.nom}`} onClick={() => ouvrir(n, true)}>
                Examen
              </button>
            </div>
          </>
        )}
      </div>
    </li>
  )
}

function AccesProfesseur({ ouvert, changer }: { ouvert: boolean; changer: (ouvert: boolean) => void }) {
  const [saisie, setSaisie] = useState<string | null>(null)
  const [refuse, setRefuse] = useState(false)
  if (ouvert) return <button onClick={() => changer(false)}>Quitter l’accès professeur</button>
  if (saisie === null) return <button onClick={() => setSaisie('')}>Accès professeur</button>

  function valider(e: FormEvent) {
    e.preventDefault()
    if (saisie!.trim().toUpperCase() !== CODE_PROFESSEUR) return setRefuse(true)
    setSaisie(null)
    changer(true)
  }
  return (
    <form onSubmit={valider}>
      <label>
        Code professeur
        <input
          autoFocus
          type="password"
          autoComplete="off"
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value)
            setRefuse(false)
          }}
        />
      </label>
      {refuse && <p role="alert">Ce code n’est pas le bon.</p>}
      <div className="agir">
        <button className="principal">Ouvrir</button>
        <button
          type="button"
          onClick={() => {
            setSaisie(null)
            setRefuse(false)
          }}
        >
          Annuler
        </button>
      </div>
    </form>
  )
}

export function resumer({ apprentissages, examens, meilleur }: Suivi): string {
  if (apprentissages === 0 && examens === 0) return 'Pas encore essayé.'
  const nombre = (n: number, nom: string, accord: string) =>
    n === 0 ? [] : [`${n} ${nom}${n > 1 ? 's' : ''} ${accord}${n > 1 ? 's' : ''}`]
  const parties = [...nombre(apprentissages, 'apprentissage', 'terminé'), ...nombre(examens, 'examen', 'rendu')]
  const bilan = meilleur ? ` Meilleur bilan : ${meilleur.justes} sur ${meilleur.total}.` : ''
  return `${parties.join(', ')}.${bilan}`
}
