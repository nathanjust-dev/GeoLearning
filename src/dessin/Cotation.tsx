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
      <path className="fleche" d={`M0 ${d}l${f} -3v6zM${longueur} ${d}l${-f} -3v6z`} />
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

/** Cote d'un cercle ou d'un arc : une flèche du centre vers le trait. `angle` choisit de quel côté l'écrire. */
export function CoteRayon(props: { centre: Point; rayon: number; angle: number; texte: string; zoom: number }) {
  const { centre, rayon, angle, texte, zoom } = props
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)]
  const r = rayon * zoom
  // Dans un petit cercle, le texte passe à l'extérieur.
  const petit = r < 80
  const bout = petit ? r + 26 : r
  const k = petit ? r + 32 : r * 0.55
  const sens = petit ? -1 : 1
  return (
    <g className="cote" transform={`translate(${centre.x * zoom} ${centre.y * zoom})`}>
      <path d={`M${petit ? ux * r : 0} ${petit ? uy * r : 0}L${ux * bout} ${uy * bout}`} />
      <path
        className="fleche"
        transform={`translate(${ux * r} ${uy * r}) rotate(${(angle * 180) / Math.PI})`}
        d={`M0 0l${-FLECHE * sens} -3v6z`}
      />
      <text x={ux * k} y={uy * k + 5} textAnchor={!petit ? 'middle' : ux < 0 ? 'end' : 'start'}>
        {texte}
      </text>
    </g>
  )
}
