import type { Point } from '../geometrie/traits'

/** Cote d'une vue. La ligne de cote est à `decalage` mm de ab, à droite si positif (y vers le bas). */
export interface Cote {
  a: Point
  b: Point
  decalage: number
  texte: string
}

const FLECHE = 9

export function Cotation({ cote, zoom }: { cote: Cote; zoom: number }) {
  const { a, b, decalage, texte } = cote
  const longueur = Math.hypot(b.x - a.x, b.y - a.y) * zoom
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const d = decalage * zoom
  const sens = Math.sign(d)
  // Entre deux attaches trop proches, les flèches passent à l'extérieur et le texte à côté.
  const serree = longueur < 40
  const f = serree ? -FLECHE : FLECHE
  return (
    <g className="cote" transform={`translate(${a.x * zoom} ${a.y * zoom}) rotate(${angle})`}>
      <path d={`M0 ${3 * sens}V${d + 5 * sens}M${longueur} ${3 * sens}V${d + 5 * sens}`} />
      <path d={serree ? `M-22 ${d}H${longueur + 22}` : `M0 ${d}H${longueur}`} />
      <path
        className="fleche"
        d={`M0 ${d}l${f} -3v6zM${longueur} ${d}l${-f} -3v6z`}
      />
      <text
        x={serree ? longueur + 26 : longueur / 2}
        y={serree ? d + 5 : d - 6}
        textAnchor={serree ? 'start' : 'middle'}
      >
        {texte}
      </text>
    </g>
  )
}
