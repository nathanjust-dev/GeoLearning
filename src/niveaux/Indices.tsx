import { useState, type ReactNode } from 'react'

/** Trois indices à la demande : une question, la méthode en mots, puis un autre exemple (D23). */
export function Indices(props: {
  question: string
  methode: string
  boutonExemple: string
  exemple: ReactNode
}) {
  const [ouverts, setOuverts] = useState(0)
  const suivant = ['Une question pour m’orienter', 'La méthode en mots', props.boutonExemple][ouverts]
  return (
    <section className="indices">
      <h3>Indices</h3>
      {ouverts >= 1 && <p>{props.question}</p>}
      {ouverts >= 2 && <p>{props.methode}</p>}
      {ouverts >= 3 && props.exemple}
      {suivant && <button onClick={() => setOuverts(ouverts + 1)}>{suivant}</button>}
    </section>
  )
}
