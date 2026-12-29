import { arc, cercle, distance, segment, type Point, type Segment, type Trait } from '../geometrie/traits'
import { intersections } from '../geometrie/intersections'
import { vers } from './arcs'
import { Exemple, modeleDeScene, type Scene } from './DemonstrationDroites'

const rayon = (o: Point, degres: number, l: number): Segment => {
  const a = (degres * Math.PI) / 180
  return segment(o, { x: o.x + l * Math.cos(a), y: o.y - l * Math.sin(a) })
}
const croisement = (a: Trait, b: Trait) => intersections(a, b).sort((p, q) => p.y - q.y)[0]!
/** Arc de centre o, entre deux angles donnés en degrés, vers le haut. */
const coup = (o: Point, r: number, de: number, a: number) => arc(o, r, (-a * Math.PI) / 180, ((a - de) * Math.PI) / 180)
const resultat = (o: Point, q: Point): Segment =>
  segment(o, { x: o.x + 1.25 * (q.x - o.x), y: o.y + 1.25 * (q.y - o.y) }, 'fort')

function sceneBissectrice(): Scene {
  const s = { x: 50, y: 225 }
  const [c1, c2] = [rayon(s, 12, 230), rayon(s, 88, 190)]
  const a = coup(s, 110, 2, 98)
  const [m, n] = [croisement(a, c1), croisement(a, c2)]
  const q = intersections(cercle(m, 95), cercle(n, 95)).sort((x, y) => distance(y, s) - distance(x, s))[0]!
  return { donnees: [c1, c2], points: [{ nom: 'S', position: s }], reperes: [[m, n], [q], []], etapes: [[a], [vers(m, q, 95), vers(n, q, 95)], [resultat(s, q)]] }
}

function sceneReport(): Scene {
  const [s, t] = [{ x: 25, y: 235 }, { x: 180, y: 185 }]
  const [c1, c2, base] = [rayon(s, 0, 120), rayon(s, 38, 120), rayon(t, 10, 125)]
  const [aS, aT] = [coup(s, 80, -8, 46), coup(t, 80, 0, 65)]
  const [m, n, u] = [croisement(aS, c1), croisement(aS, c2), croisement(aT, base)]
  const e = distance(m, n)
  const q = croisement(cercle(u, e), aT)
  return {
    donnees: [c1, c2, base],
    points: [
      { nom: 'S', position: s },
      { nom: 'T', position: t },
    ],
    reperes: [[m, n, u], [q], []],
    etapes: [[aS, aT], [vers(m, n, e, 0.2), vers(u, q, e)], [resultat(t, q)]],
  }
}

function sceneSoixante(): Scene {
  const o = { x: 70, y: 215 }
  const base = rayon(o, -4, 215)
  const a = coup(o, 130, -12, 72)
  const m = croisement(a, base)
  const q = croisement(cercle(m, 130), a)
  return { donnees: [base], points: [{ nom: 'O', position: o }], reperes: [[m], [q], []], etapes: [[a], [vers(m, q, 130)], [resultat(o, q)]] }
}

const BISSECTRICE = sceneBissectrice()
const REPORT = sceneReport()
const SOIXANTE = sceneSoixante()

export const DemonstrationBissectrice = ({ etape }: { etape: number }) => <Exemple scene={BISSECTRICE} etape={etape} />
export const DemonstrationReport = ({ etape }: { etape: number }) => <Exemple scene={REPORT} etape={etape} />
export const DemonstrationSoixante = ({ etape }: { etape: number }) => <Exemple scene={SOIXANTE} etape={etape} />
export const MODELE_BISSECTRICE = modeleDeScene(BISSECTRICE)
export const MODELE_REPORT = modeleDeScene(REPORT)
export const MODELE_SOIXANTE = modeleDeScene(SOIXANTE)
