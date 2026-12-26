import { useEffect, useRef, useState } from 'react'
import { Compas, PointeCrayon, Regle } from '../dessin/Instruments'
import { TraitCrayon } from '../dessin/TraitCrayon'
import { arc, segment, type Point, type Trait } from '../geometrie/traits'

/** Le geste est montré sur un autre segment, jamais sur le dessin de l'élève (décision D23). */
const C: Point = { x: 190, y: 190 }
const D: Point = { x: 240, y: 310 }
const RAYON = 90
const DUREE = 7000

const AXE = Math.atan2(D.y - C.y, D.x - C.x)
const OUVERTURE = Math.acos(Math.hypot(D.x - C.x, D.y - C.y) / 2 / RAYON)
const DEMI_ARC = 0.28

const sur = (centre: Point, angle: number): Point => ({
  x: centre.x + RAYON * Math.cos(angle),
  y: centre.y + RAYON * Math.sin(angle),
})
const croisement = (cote: number) => sur(C, AXE + cote * OUVERTURE)
const angles = (cote: number) => ({ c: AXE + cote * OUVERTURE, d: AXE + Math.PI - cote * OUVERTURE })
const arcs = (cote: number): Trait[] => [
  arc(C, RAYON, angles(cote).c - DEMI_ARC, 2 * DEMI_ARC),
  arc(D, RAYON, angles(cote).d - DEMI_ARC, 2 * DEMI_ARC),
]

/** Avancement, entre 0 et 1, d'une phase qui va de `debut` à `fin`. */
const phase = (t: number, debut: number, fin: number) => Math.min(1, Math.max(0, (t - debut) / (fin - debut)))

export function DemonstrationMediatrice({ etape }: { etape: number }) {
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
      const avance = Math.min(1, (instant - depart) / DUREE)
      setT(avance)
      if (avance < 1) image = requestAnimationFrame(avancer)
    }
    image = requestAnimationFrame(avancer)
    return () => cancelAnimationFrame(image)
  }, [etape, lecture])

  return (
    <figure className="demonstration" ref={figure}>
      <svg viewBox="60 10 310 390" role="img" aria-label="Le geste montré sur un autre segment, CD">
        {etape < 2 ? <GesteCompas cote={etape === 0 ? 1 : -1} t={t} /> : <GesteRegle t={t} />}
        <g className="donnees">
          <TraitCrayon trait={segment(C, D)} zoom={1} />
        </g>
        {[{ nom: 'C', p: C }, { nom: 'D', p: D }].map(({ nom, p }) => (
          <g key={nom} className="point" transform={`translate(${p.x} ${p.y})`}>
            <path d="M-5 -5L5 5M-5 5L5 -5" />
            <text x={10} y={nom === 'C' ? -8 : 20}>{nom}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        Exemple sur un autre segment, CD.{' '}
        <button onClick={() => setLecture((n) => n + 1)}>Rejouer</button>
      </figcaption>
    </figure>
  )
}

function GesteCompas({ cote, t }: { cote: number; t: number }) {
  const { c, d } = angles(cote)
  const surC = phase(t, 0.12, 0.45)
  const surD = phase(t, 0.6, 0.93)
  const depuisC = t < 0.52
  const centre = depuisC ? C : D
  const angle = (depuisC ? c : d) - DEMI_ARC + 2 * DEMI_ARC * (depuisC ? surC : surD)
  const traces: Trait[] = cote === -1 ? arcs(1) : []
  if (surC > 0) traces.push(arc(C, RAYON, c - DEMI_ARC, 2 * DEMI_ARC * surC))
  if (surD > 0) traces.push(arc(D, RAYON, d - DEMI_ARC, 2 * DEMI_ARC * surD))
  return (
    <>
      <Traits traits={traces} />
      <Compas pointe={centre} mine={sur(centre, angle)} crayon="fin" />
    </>
  )
}

function GesteRegle({ t }: { t: number }) {
  const [p, q] = [croisement(1), croisement(-1)]
  const [gauche, droite] = p.x < q.x ? [p, q] : [q, p]
  const avance = phase(t, 0.35, 0.95)
  const crayon = {
    x: gauche.x + avance * (droite.x - gauche.x),
    y: gauche.y + avance * (droite.y - gauche.y),
  }
  return (
    <>
      {t > 0.15 && <Regle a={gauche} b={droite} crayon={crayon} />}
      <Traits
        traits={[...arcs(1), ...arcs(-1), ...(avance > 0 ? [segment(gauche, crayon, 'fort')] : [])]}
      />
      {t > 0.25 && <PointeCrayon position={crayon} crayon="fort" />}
    </>
  )
}

function Traits({ traits }: { traits: Trait[] }) {
  return traits.map((trait, i) => <TraitCrayon key={i} trait={trait} zoom={1} />)
}
