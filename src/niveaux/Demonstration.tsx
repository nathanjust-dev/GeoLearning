import { useEffect, useRef, useState, type ReactNode } from 'react'
import { TraitCrayon } from '../dessin/TraitCrayon'
import type { Trait } from '../geometrie/traits'

/** Avancement, entre 0 et 1, d'une phase qui va de `debut` à `fin`. */
export const phase = (t: number, debut: number, fin: number) =>
  Math.min(1, Math.max(0, (t - debut) / (fin - debut)))

/** Geste animé, toujours sur un autre exemple que celui de l'élève (décision D23). */
export function Demonstration(props: {
  viewBox: string
  duree: number
  description: string
  legende: string
  children: (t: number) => ReactNode
}) {
  const { duree } = props
  const [lecture, setLecture] = useState(0)
  const [t, setT] = useState(0)
  const figure = useRef<HTMLElement>(null)

  // Accolades nécessaires : certains navigateurs renvoient une promesse, que React
  // prendrait pour une fonction de nettoyage.
  useEffect(() => {
    figure.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setT(1)
      return
    }
    let image = 0
    let depart: number | null = null
    const avancer = (instant: number) => {
      depart ??= instant
      const avance = Math.min(1, (instant - depart) / duree)
      setT(avance)
      if (avance < 1) image = requestAnimationFrame(avancer)
    }
    image = requestAnimationFrame(avancer)
    return () => cancelAnimationFrame(image)
  }, [duree, lecture])

  return (
    <figure className="demonstration" ref={figure}>
      <svg viewBox={props.viewBox} role="img" aria-label={props.description}>
        {props.children(t)}
      </svg>
      <figcaption>
        {props.legende} <button onClick={() => setLecture((n) => n + 1)}>Rejouer</button>
      </figcaption>
    </figure>
  )
}

export function Traits({ traits }: { traits: Trait[] }) {
  return traits.map((trait, i) => <TraitCrayon key={i} trait={trait} zoom={1} />)
}
