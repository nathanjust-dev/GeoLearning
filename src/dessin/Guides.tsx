import type { Point, Segment } from '../geometrie/traits'
import type { Visee } from './croquis'

/** Repères affichés par les outils pendant le tracé (décision D95). Positions en pixels. */

/** Droite suivie par le tracé, prolongée au-delà de l'écran, ou limitée à ab. */
export function GuideDroit({ a, b, choisi, court }: { a: Point; b: Point; choisi?: boolean; court?: boolean }) {
  const n = Math.hypot(b.x - a.x, b.y - a.y)
  if (n < 1) return null
  const k = court ? 0 : 3000 / n
  const [dx, dy] = [(b.x - a.x) * k, (b.y - a.y) * k]
  return (
    <line
      className={choisi ? 'guide guide-choisi' : 'guide'}
      data-guide="droite"
      x1={a.x - dx}
      y1={a.y - dy}
      x2={b.x + dx}
      y2={b.y + dy}
    />
  )
}

/** Rayon en cours. `entier` : le cercle complet, dont on ne trace qu'une partie. */
export function GuideCercle({ centre, sur, entier }: { centre: Point; sur: Point; entier: boolean }) {
  return (
    <g className="guide" data-guide="cercle">
      {entier && <circle cx={centre.x} cy={centre.y} r={Math.hypot(sur.x - centre.x, sur.y - centre.y)} />}
      <line x1={centre.x} y1={centre.y} x2={sur.x} y2={sur.y} />
    </g>
  )
}

/** Angle mesuré : ses deux côtés et un petit arc entre eux. */
export function GuideAngle({ sommet: s, a, b }: { sommet: Point; a: Point; b: Point }) {
  const vers = (p: Point) => Math.atan2(p.y - s.y, p.x - s.x)
  const sur = (t: number) => `${s.x + 30 * Math.cos(t)} ${s.y + 30 * Math.sin(t)}`
  const sens = Math.sin(vers(b) - vers(a)) >= 0 ? 1 : 0
  return (
    <g className="guide" data-guide="angle">
      <path d={`M${a.x} ${a.y}L${s.x} ${s.y}L${b.x} ${b.y}`} />
      <path className="angle-droit" d={`M${sur(vers(a))}A30 30 0 0 ${sens} ${sur(vers(b))}`} />
    </g>
  )
}

/** Petit carré de l'angle droit, au pied de la perpendiculaire. */
export function AngleDroit({ pied, base, vers }: { pied: Point; base: Pick<Segment, 'a' | 'b'>; vers: Point }) {
  const unite = (x: number, y: number) => {
    const n = Math.hypot(x, y) || 1
    return { x: (11 * x) / n, y: (11 * y) / n }
  }
  const u = unite(base.b.x - base.a.x, base.b.y - base.a.y)
  const v = unite(vers.x - pied.x, vers.y - pied.y)
  return <path className="angle-droit" d={`M${pied.x + u.x} ${pied.y + u.y}l${v.x} ${v.y}l${-u.x} ${-u.y}`} />
}

/** Marque de l'accrochage : carré sur un point, croix sur un trait, petit point sinon. */
export function Marque({ position: { x, y }, sorte }: { position: Point; sorte: Visee['sorte'] }) {
  if (sorte === 'point') return <rect className="cible" x={x - 5} y={y - 5} width={10} height={10} />
  if (sorte === 'libre') return <circle className="cible cible-libre" cx={x} cy={y} r={2.5} />
  return <path className="cible" d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} />
}

/** Étiquette près du curseur : raison de l'accrochage et mesure. */
export function Bulle(props: { position: Point; texte: string; largeur: number; saisie?: boolean }) {
  const { position, texte, largeur, saisie } = props
  const l = texte.length * 6.6 + 14
  const x = position.x + 18 + l > largeur ? position.x - 18 - l : position.x + 18
  return (
    <g
      className={saisie ? 'bulle bulle-saisie' : 'bulle'}
      data-testid="bulle"
      transform={`translate(${x} ${position.y + 14})`}
    >
      <rect width={l} height={21} rx={2} />
      <text x={l / 2} y={15} textAnchor="middle">
        {texte}
      </text>
    </g>
  )
}

/** Pointeur des exemples animés. */
export function Curseur({ position }: { position: Point }) {
  return (
    <path
      className="curseur"
      data-guide="curseur"
      transform={`translate(${position.x} ${position.y})`}
      d="M0 0V17L4.5 13L8 20L11 18.5L7.7 12H13.5Z"
    />
  )
}
