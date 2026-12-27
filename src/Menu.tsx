import { DEBLOCAGE_ACTIF, PARCOURS, type Niveau } from './parcours'
import { blocOuvert, estReussi, suiviDe, type Progression, type Suivi } from './progression'

export function Menu(props: {
  progression: Progression
  enregistrable: boolean
  ouvrir: (niveau: Niveau, examen: boolean) => void
}) {
  const { progression } = props
  const niveaux = PARCOURS.flatMap((b) => b.niveaux)
  const reussis = niveaux.filter((n) => estReussi(suiviDe(progression, n.id))).length
  return (
    <div className="menu">
      <h2>Parcours</h2>
      <p>
        {reussis} {reussis > 1 ? 'niveaux réussis' : 'niveau réussi'} sur {niveaux.length}. Un niveau est
        réussi quand son examen est entièrement juste.
      </p>
      {!props.enregistrable && (
        <p className="erreur" role="alert">
          Ce navigateur refuse d’enregistrer la progression : elle sera perdue à la fermeture de la page.
        </p>
      )}
      {PARCOURS.map((bloc, rang) => {
        const ouvert = blocOuvert(PARCOURS, rang, progression, DEBLOCAGE_ACTIF)
        return (
          <section key={bloc.nom} aria-label={bloc.nom}>
            <h3>{bloc.nom}</h3>
            {!ouvert && <p>Ce bloc s’ouvre quand les niveaux indispensables du précédent sont réussis.</p>}
            <ul>
              {bloc.niveaux.map((n) => (
                <li key={n.id} className="carte" data-testid={`niveau-${n.id}`}>
                  <div>
                    <h4>
                      {n.nom}
                      {estReussi(suiviDe(progression, n.id)) && <span className="fait"> : réussi</span>}
                    </h4>
                    <p>{n.description}</p>
                    <p className="suivi">{resumer(suiviDe(progression, n.id))}</p>
                  </div>
                  <div className="groupe">
                    <button
                      disabled={!ouvert}
                      aria-label={`Apprentissage, ${n.nom}`}
                      onClick={() => props.ouvrir(n, false)}
                    >
                      Apprentissage
                    </button>
                    <button
                      disabled={!ouvert}
                      aria-label={`Examen, ${n.nom}`}
                      onClick={() => props.ouvrir(n, true)}
                    >
                      Examen
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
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
