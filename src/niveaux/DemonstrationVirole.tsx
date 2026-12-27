import type { ReactNode } from 'react'
import { petitTrait } from '../dessin/gestes'
import { Compas, Equerre, PointeCrayon, Regle } from '../dessin/Instruments'
import { arc, distance, segment, type Point, type Trait } from '../geometrie/traits'
import { Demonstration, Traits, phase } from './Demonstration'

/** Autre rectangle, sans rapport avec les cotes de l'élève : 230 × 100. */
const A: Point = { x: 50, y: 270 }
const B: Point = { x: 280, y: 270 }
const C: Point = { x: 280, y: 170 }
const D: Point = { x: 50, y: 170 }
const DEMI_ARC = 0.16

const base = [segment(A, { x: 300, y: 270 }), petitTrait(B, A, B, 14, 'fin')]
const montant = (p: Point, k = 1) => segment(p, { x: p.x, y: p.y - 130 * k })
const montants = [montant(A), montant(B)]
const angle = (o: Point, p: Point) => Math.atan2(p.y - o.y, p.x - o.x)
const arcVers = (o: Point, p: Point, k = 1): Trait =>
  arc(o, distance(o, p), angle(o, p) - DEMI_ARC, 2 * DEMI_ARC * k)
const entre = (p: Point, q: Point, k: number): Point => ({ x: p.x + k * (q.x - p.x), y: p.y + k * (q.y - p.y) })

export function DemonstrationVirole({ etape }: { etape: number }) {
  const Geste = GESTES[etape]!
  return (
    <Demonstration
      viewBox="0 0 340 330"
      duree={8000}
      description="Le geste montré sur un autre rectangle"
      legende="Exemple sur un autre rectangle."
    >
      {(t) => (
        <>
          {Geste(t)}
          {NOMS.slice(0, etape < 3 ? 2 : 4).map(({ nom, p, dy }) => (
            <g key={nom} className="point">
              <text x={p.x + (p.x < 100 ? -18 : 18)} y={p.y + dy} textAnchor="middle">
                {nom}
              </text>
            </g>
          ))}
        </>
      )}
    </Demonstration>
  )
}

const NOMS = [
  { nom: 'A', p: A, dy: -8 },
  { nom: 'B', p: B, dy: -8 },
  { nom: 'C', p: C, dy: -6 },
  { nom: 'D', p: D, dy: -6 },
]

const GESTES: ((t: number) => ReactNode)[] = [longueur, perpendiculaires, hauteur, diagonales, contour]

function longueur(t: number) {
  const k = phase(t, 0.2, 0.7)
  const crayon = entre(A, B, k)
  return (
    <>
      <Regle a={A} b={B} crayon={null} graduation={{ zoom: 1, repere: distance(A, B) }} />
      <Traits traits={[...(k > 0 ? [segment(A, crayon)] : []), ...(t > 0.85 ? [base[1]!] : [])]} />
      <PointeCrayon position={crayon} crayon="fin" />
    </>
  )
}

function perpendiculaires(t: number) {
  const [kA, kB] = [phase(t, 0.15, 0.45), phase(t, 0.65, 0.95)]
  const [pied, k] = t < 0.52 ? [A, kA] : [B, kB]
  const crayon = { x: pied.x, y: pied.y - 130 * k }
  return (
    <>
      <Equerre pied={pied} base={{ x: 1, y: 0 }} crayon={crayon} />
      <Traits traits={[...base, ...(kA > 0 ? [montant(A, kA)] : []), ...(kB > 0 ? [montant(B, kB)] : [])]} />
      <PointeCrayon position={crayon} crayon="fin" />
    </>
  )
}

/** Deux arcs de même ouverture, l'un après l'autre. */
function deuxArcs(t: number, fin: number, [o1, p1]: [Point, Point], [o2, p2]: [Point, Point]) {
  const [k1, k2] = [phase(t, 0.12 * fin, 0.4 * fin), phase(t, 0.65 * fin, 0.95 * fin)]
  const premier = t < 0.52 * fin
  const [o, p, k] = premier ? [o1, p1, k1] : [o2, p2, k2]
  const a = angle(o, p) - DEMI_ARC + 2 * DEMI_ARC * k
  const r = distance(o, p)
  return {
    traits: [...(k1 > 0 ? [arcVers(o1, p1, k1)] : []), ...(k2 > 0 ? [arcVers(o2, p2, k2)] : [])],
    compas: <Compas pointe={o} mine={{ x: o.x + r * Math.cos(a), y: o.y + r * Math.sin(a) }} crayon="fin" />,
  }
}

function hauteur(t: number) {
  const { traits, compas } = deuxArcs(t, 0.65, [A, D], [B, C])
  const k = phase(t, 0.75, 0.97)
  const crayon = entre(D, C, k)
  return (
    <>
      {t > 0.65 && <Regle a={D} b={C} crayon={null} />}
      <Traits traits={[...base, ...montants, ...traits, ...(k > 0 ? [segment(D, crayon)] : [])]} />
      {t > 0.65 ? <PointeCrayon position={crayon} crayon="fin" /> : compas}
    </>
  )
}

const HAUTEURS = [arcVers(A, D), arcVers(B, C), segment(D, C)]

function diagonales(t: number) {
  const { traits, compas } = deuxArcs(t, 1, [A, C], [B, D])
  return (
    <>
      <Traits traits={[...base, ...montants, ...HAUTEURS, ...traits]} />
      {compas}
    </>
  )
}

function contour(t: number) {
  const coins = [A, B, C, D, A]
  const avance = phase(t, 0.08, 0.96) * 4
  const cote = Math.min(3, Math.floor(avance))
  const [p, q] = [coins[cote]!, coins[cote + 1]!]
  const crayon = entre(p, q, avance - cote)
  const forts = coins.slice(0, cote).map((c, i) => segment(c, coins[i + 1]!, 'fort'))
  if (avance > cote) forts.push(segment(p, crayon, 'fort'))
  return (
    <>
      <Regle a={p} b={q} crayon={null} />
      <Traits traits={[...base, ...montants, ...HAUTEURS, ...forts]} />
      <PointeCrayon position={crayon} crayon="fort" />
    </>
  )
}
