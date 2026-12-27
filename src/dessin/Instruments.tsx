import { ecrireNombre } from '../calcul/calcul'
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
/** Jour (pixels) laissé entre l'instrument et le trait, pour que le trait reste visible. */
const JOUR = 3

/** Graduations en mm depuis le point a, avec un repère facultatif à une longueur donnée. */
export interface Graduation {
  zoom: number
  repere: number | null
}

/** Règle posée contre a et b. Elle s'étend jusqu'au crayon et jusqu'au repère. */
export function Regle({
  a,
  b,
  crayon,
  graduation,
}: {
  a: Point
  b: Point
  crayon: Point | null
  graduation?: Graduation
}) {
  const longueur = Math.hypot(b.x - a.x, b.y - a.y)
  if (longueur < 1) return null
  const [ux, uy] = [(b.x - a.x) / longueur, (b.y - a.y) / longueur]
  // La règle reste sous le trait et ses chiffres à l'endroit, quel que soit le sens de pose.
  const sens = ux >= 0 ? 1 : -1
  const avances = [0, longueur]
  if (crayon) avances.push((crayon.x - a.x) * ux + (crayon.y - a.y) * uy)
  if (graduation?.repere) avances.push(graduation.repere * graduation.zoom)
  const debut = Math.min(...avances) - DEBORD
  const fin = Math.max(...avances) + DEBORD
  const angle = (Math.atan2(sens * uy, sens * ux) * 180) / Math.PI
  return (
    <g
      className="instrument"
      data-instrument="regle"
      transform={`translate(${a.x} ${a.y}) rotate(${angle})`}
    >
      <rect
        className="regle"
        x={sens > 0 ? debut : -fin}
        y={JOUR}
        width={fin - debut}
        height={LARGEUR_REGLE}
      />
      {graduation && <Graduations {...graduation} fin={fin} sens={sens} />}
    </g>
  )
}

function Graduations({ zoom, repere, fin, sens }: Graduation & { fin: number; sens: number }) {
  const pas = [1, 5, 10, 50, 100].find((p) => p * zoom >= 4) ?? 500
  const chiffres = [10, 50, 100, 200, 500].find((p) => p * zoom >= 38) ?? 1000
  const traits: string[] = []
  const nombres: number[] = []
  for (let mm = 0; mm * zoom <= fin; mm += pas) {
    const hauteur = mm % chiffres === 0 ? 14 : mm % (pas * 5) === 0 ? 10 : 6
    traits.push(`M${sens * mm * zoom} ${JOUR}v${hauteur}`)
    if (mm % chiffres === 0) nombres.push(mm)
  }
  return (
    <>
      <path className="graduations" d={traits.join('')} />
      {nombres.map((mm) => (
        <text key={mm} className="chiffre" x={sens * mm * zoom} y={JOUR + 26} textAnchor="middle">
          {mm}
        </text>
      ))}
      {repere !== null && (
        <g className="repere-longueur" transform={`translate(${sens * repere * zoom} ${JOUR})`}>
          <path d="M0 0L6 11H-6Z" />
          <text y={40} textAnchor="middle">
            {ecrireNombre(repere, 2)}
          </text>
        </g>
      )}
    </>
  )
}

/** Équerre dont l'angle droit est au pied, sur la droite de direction donnée par `base`. */
export function Equerre({ pied, base, crayon }: { pied: Point; base: Point; crayon: Point | null }) {
  const n = Math.hypot(base.x, base.y)
  // La base part vers la gauche, à l'opposé du crayon, pour ne pas le gêner.
  const s = base.x > 0 || (base.x === 0 && base.y > 0) ? -1 : 1
  const [ux, uy] = [(s * base.x) / n, (s * base.y) / n]
  const haut = { x: -uy, y: ux }
  const avance = crayon ? (crayon.x - pied.x) * haut.x + (crayon.y - pied.y) * haut.y : 0
  // Sans tracé en cours, l'équerre se dresse vers le haut de l'écran.
  const cote = Math.abs(avance) > 8 ? Math.sign(avance) : haut.y <= 0 ? 1 : -1
  const hauteur = Math.max(170, Math.abs(avance) + 60)
  const point = (u: number, v: number) =>
    `${pied.x + u * ux + v * cote * haut.x},${pied.y + u * uy + v * cote * haut.y}`
  const o = JOUR
  return (
    <g className="instrument" data-instrument="equerre">
      <path
        className="regle"
        fillRule="evenodd"
        d={`M${point(o, o)}L${point(o, hauteur)}L${point(115, o)}ZM${point(o + 20, o + 20)}L${point(o + 20, o + 20 + (hauteur - o) * 0.4)}L${point(65, o + 20)}Z`}
      />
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
