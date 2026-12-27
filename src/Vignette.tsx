import { chemin } from './dessin/TraitCrayon'
import type { Fiche } from './parcours'
import { cadreDe } from './traces/niveaux'

/**
 * Images du menu : la figure de départ et le résultat seulement. Les traits de construction n'y
 * figurent pas, pour ne pas donner la méthode (décision D83).
 */
const FIGURES = {
  mediatrice: ['M20 40H80', 'M50 8V72'],
  perpendiculaire: ['M10 62H90', 'M50 10V62'],
  parallele: ['M10 62H90', 'M10 30H90'],
  bissectrice: ['M88 66H12L66 12', 'M12 66L84 36.2'],
  angle: ['M52 66H8L30 30', 'M92 66H54L73 34.9'],
  soixante: ['M14 66H88', 'M18 66L42 24.4'],
  vues: ['M14 16H44V40H14ZM14 50H44V68H14Z', 'M58 16L88 40'],
  virole: ['M8 22a14 6 0 0 1 28 0v36a14 6 0 0 1-28 0zM8 22a14 6 0 0 0 28 0', 'M46 24H94V60H46Z'],
  biais: ['M8 20L36 34V58a14 6 0 0 1-28 0z', 'M46 60V22C56 22 60 44 70 44S84 22 94 22V60Z'],
  cone: ['M8 60L22 16L36 60a14 5 0 0 1-28 0', 'M70 14L46 52A45 45 0 0 0 94 52Z'],
  carre: ['M8 60H36L30 24H14Z', 'M46 60L56 26Q72 16 88 28L92 60Z'],
} as const

export type NomVignette = keyof typeof FIGURES

export function Vignette({ image }: { image: Fiche['vignette'] }) {
  if (typeof image !== 'string') {
    return (
      <svg className="vignette vignette-figure" viewBox={cadreDe(image)} aria-hidden="true">
        <path className="depart" d={image.donnees.map((t) => chemin(t, 1)).join('')} />
        <path className="resultat" pathLength={1} d={image.resultat.map((t) => chemin(t, 1)).join('')} />
      </svg>
    )
  }
  const [depart, resultat] = FIGURES[image]
  return (
    <svg className="vignette" viewBox="0 0 100 80" aria-hidden="true">
      <path className="depart" d={depart} />
      <path className="resultat" pathLength={1} d={resultat} />
    </svg>
  )
}
