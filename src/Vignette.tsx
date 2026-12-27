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
  segment: ['M12 40H88', 'M12 32V48M31 32V48M50 32V48M69 32V48M88 32V48'],
  cercle: ['M50 8a32 32 0 1 0 .01 0', 'M50 8L77.7 24V56L50 72L22.3 56V24Z'],
  cordes: ['M50 8a32 32 0 1 0 .01 0', 'M50 8L66 12.3L77.7 24L82 40'],
  tangente: ['M50 28a20 20 0 1 0 .01 0', 'M14 28H86'],
  centre: ['M16 52a36 36 0 0 1 68 0', 'M46 60l8 8M54 60l-8 8'],
  raccord: ['M14 10V40M42 68H88', 'M14 40a28 28 0 0 0 28 28'],
  vues: ['M14 16H44V40H14ZM14 50H44V68H14Z', 'M58 16L88 40'],
  virole: ['M8 22a14 6 0 0 1 28 0v36a14 6 0 0 1-28 0zM8 22a14 6 0 0 0 28 0', 'M46 24H94V60H46Z'],
  biais: ['M8 20L36 34V58a14 6 0 0 1-28 0z', 'M46 60V22C56 22 60 44 70 44S84 22 94 22V60Z'],
  cone: ['M8 60L22 16L36 60a14 5 0 0 1-28 0', 'M70 14L46 52A45 45 0 0 0 94 52Z'],
  carre: ['M8 60H36L30 24H14Z', 'M46 60L56 26Q72 16 88 28L92 60Z'],
} as const

export type NomVignette = keyof typeof FIGURES

export function Vignette({ nom }: { nom: NomVignette }) {
  const [depart, resultat] = FIGURES[nom]
  return (
    <svg className="vignette" viewBox="0 0 100 80" aria-hidden="true">
      <path className="depart" d={depart} />
      <path className="resultat" pathLength={1} d={resultat} />
    </svg>
  )
}
