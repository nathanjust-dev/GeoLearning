import type { Crayon, Point } from '../geometrie/traits'

/** Compas vu de face. Les positions sont en pixels. */
export function Compas({ pointe, mine, crayon }: { pointe: Point; mine: Point; crayon: Crayon }) {
  const demi = Math.hypot(mine.x - pointe.x, mine.y - pointe.y) / 2
  const branche = Math.max(150, demi * 1.12)
  const tete = {
    x: (pointe.x + mine.x) / 2,
    y: (pointe.y + mine.y) / 2 - Math.sqrt(branche * branche - demi * demi),
  }
  return (
    <g className="instrument" data-instrument="compas">
      <Branche tete={tete} bout={pointe} classe="aiguille" />
      <Branche tete={tete} bout={mine} classe={`mine mine-${crayon}`} />
      <line className="poignee" x1={tete.x} y1={tete.y - 8} x2={tete.x} y2={tete.y - 30} />
      <circle className="charniere" cx={tete.x} cy={tete.y} r={10} />
    </g>
  )
}

function Branche({ tete, bout, classe }: { tete: Point; bout: Point; classe: string }) {
  const longueur = Math.hypot(bout.x - tete.x, bout.y - tete.y)
  const angle = (Math.atan2(bout.y - tete.y, bout.x - tete.x) * 180) / Math.PI
  return (
    <g transform={`translate(${tete.x} ${tete.y}) rotate(${angle})`}>
      <polygon
        className="branche"
        points={`0,-6 ${longueur - 26},-3.5 ${longueur - 26},3.5 0,6`}
      />
      <polygon
        className={classe}
        points={`${longueur - 26},-3 ${longueur - 9},-2.5 ${longueur},0 ${longueur - 9},2.5 ${longueur - 26},3`}
      />
    </g>
  )
}

const LARGEUR_REGLE = 46
const DEBORD = 70
/** Jour (pixels) laissé entre la règle et le trait, pour que la mine et le trait restent visibles. */
const JOUR = 3

/** Règle non graduée (décision D13) posée contre a et b. Elle s'étend jusqu'au crayon. */
export function Regle({ a, b, crayon }: { a: Point; b: Point; crayon: Point | null }) {
  const longueur = Math.hypot(b.x - a.x, b.y - a.y)
  if (longueur < 1) return null
  const [ux, uy] = [(b.x - a.x) / longueur, (b.y - a.y) / longueur]
  const avance = crayon ? (crayon.x - a.x) * ux + (crayon.y - a.y) * uy : 0
  const debut = Math.min(0, avance) - DEBORD
  const fin = Math.max(longueur, avance) + DEBORD
  const angle = (Math.atan2(uy, ux) * 180) / Math.PI
  // La règle reste toujours sous le trait, quel que soit le sens de pose.
  const dessous = ux >= 0 ? JOUR : -LARGEUR_REGLE - JOUR
  return (
    <g
      className="instrument"
      data-instrument="regle"
      transform={`translate(${a.x} ${a.y}) rotate(${angle})`}
    >
      <rect className="regle" x={debut} y={dessous} width={fin - debut} height={LARGEUR_REGLE} />
    </g>
  )
}

/** Pointe du crayon posée sur la feuille. */
export function PointeCrayon({ position, crayon }: { position: Point; crayon: Crayon }) {
  return (
    <g
      className="instrument"
      transform={`translate(${position.x} ${position.y}) rotate(-60)`}
      data-instrument="crayon"
    >
      <polygon className="bois" points="0,0 14,-5 14,5" />
      <polygon className={`mine-${crayon}`} points="0,0 6,-2 6,2" />
      <rect className={`corps corps-${crayon}`} x={14} y={-5} width={62} height={10} />
    </g>
  )
}
