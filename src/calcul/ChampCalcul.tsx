import { useRef } from 'react'
import { calculer, ecrireNombre, lireNombre } from './calcul'

const TOUCHES = [
  ...['7', '8', '9', '÷', '('],
  ...['4', '5', '6', '×', ')'],
  ...['1', '2', '3', '−', 'π'],
  ...['0', ',', '+', '⌫', 'C'],
]
const NOMS: Record<string, string> = { '⌫': 'Effacer un caractère', C: 'Tout effacer' }

/**
 * Case réponse et calculatrice réunies (décision D61) : l'élève écrit son calcul, le résultat
 * s'affiche aussitôt, et c'est ce résultat qui est vérifié. Rien à recopier.
 */
export function ChampCalcul(props: { nom: string; valeur: string; changer: (texte: string) => void; bouton?: string }) {
  const { nom, valeur, changer } = props
  const champ = useRef<HTMLInputElement>(null)
  const resultat = lireNombre(valeur) === null ? calculer(valeur) : null

  function appuyer(touche: string) {
    const c = champ.current!
    if (touche === 'C') return changer('')
    const [debut, fin] = [c.selectionStart ?? valeur.length, c.selectionEnd ?? valeur.length]
    if (touche === '⌫') c.setRangeText('', debut === fin ? Math.max(0, debut - 1) : debut, fin, 'end')
    else c.setRangeText(touche, debut, fin, 'end')
    changer(c.value)
  }

  return (
    <div className="champ-calcul">
      <div className="reponse">
        <input
          ref={champ}
          aria-label={nom}
          placeholder="Nombre ou calcul"
          autoComplete="off"
          value={valeur}
          onChange={(e) => changer(e.target.value)}
        />
        <button className="principal">{props.bouton ?? 'Valider'}</button>
      </div>
      <p className="resultat" aria-live="polite">
        {resultat === null ? '\u00a0' : `= ${ecrireNombre(resultat, 4)} mm`}
      </p>
      <div className="touches">
        {TOUCHES.map((t) => (
          // Le clic ne doit pas retirer le curseur de la case.
          <button
            key={t}
            type="button"
            aria-label={NOMS[t]}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => appuyer(t)}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}
