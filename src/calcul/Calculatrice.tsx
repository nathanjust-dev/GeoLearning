import { useState } from 'react'
import { calculer, ecrireNombre } from './calcul'

const TOUCHES = [
  ...['7', '8', '9', '÷', '('],
  ...['4', '5', '6', '×', ')'],
  ...['1', '2', '3', '−', 'π'],
  ...['0', ',', 'C', '+', '='],
]

/** L'élève écrit son calcul lui-même (décision D54). */
export function Calculatrice() {
  const [expression, setExpression] = useState('')
  const [resultat, setResultat] = useState<string | null>(null)

  function evaluer() {
    const n = calculer(expression)
    setResultat(n === null ? 'Calcul incomplet ou impossible' : `= ${ecrireNombre(n, 4)}`)
  }

  function appuyer(touche: string) {
    if (touche === '=') return evaluer()
    setResultat(null)
    setExpression(touche === 'C' ? '' : expression + touche)
  }

  return (
    <section className="calculatrice">
      <h3>Calculatrice</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          evaluer()
        }}
      >
        <input
          aria-label="Calcul"
          value={expression}
          onChange={(e) => {
            setExpression(e.target.value)
            setResultat(null)
          }}
        />
      </form>
      <p role="status" className="resultat">
        {resultat ?? '\u00a0'}
      </p>
      <div className="touches">
        {TOUCHES.map((t) => (
          <button key={t} type="button" aria-label={t === 'C' ? 'Effacer le calcul' : undefined} onClick={() => appuyer(t)}>
            {t}
          </button>
        ))}
      </div>
    </section>
  )
}
