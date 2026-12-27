import { Curseur, GuideCercle } from '../dessin/Guides'
import { TraitCrayon } from '../dessin/TraitCrayon'
import { arc, cercle, courbe, segment, type Point, type Trait } from '../geometrie/traits'
import { intersections } from '../geometrie/intersections'
import { Demonstration, Traits, phase } from './Demonstration'
import type { FigureModele } from './Modele'

/** Exemples animés, toujours sur une autre figure que celle de l'élève (décision D23). */
export interface Scene {
  donnees: Trait[]
  points: { nom: string; position: Point }[]
  /** Gestes de chaque étape du niveau. Ceux des étapes précédentes restent affichés. */
  etapes: Trait[][]
  /** Points que chaque étape fait trouver, pour le modèle « À obtenir ». */
  reperes?: Point[][]
  /** Partie de la feuille à montrer. */
  cadre?: string
}

/** La même figure, sans ses constructions : la dernière étape trace le résultat. */
export const modeleDeScene = ({ donnees, points, etapes, reperes }: Scene): FigureModele => ({
  donnees,
  points,
  resultat: etapes.at(-1)!,
  reperes,
})

/** Début du trait, jusqu'à la fraction k. */
function partiel(t: Trait, k: number): Trait {
  if (t.type === 'courbe') return courbe(t.points.slice(0, Math.max(3, Math.ceil(k * t.points.length))), t.crayon)
  if (t.type === 'arc') return arc(t.centre, t.rayon, t.debut, t.etendue * k, t.crayon)
  return segment(t.a, { x: t.a.x + k * (t.b.x - t.a.x), y: t.a.y + k * (t.b.y - t.a.y) }, t.crayon)
}

function bout(t: Trait, k: number): Point {
  if (t.type === 'courbe') return t.points[Math.round(k * (t.points.length - 1))]!
  if (t.type === 'segment') return { x: t.a.x + k * (t.b.x - t.a.x), y: t.a.y + k * (t.b.y - t.a.y) }
  const a = t.debut + k * t.etendue
  return { x: t.centre.x + t.rayon * Math.cos(a), y: t.centre.y + t.rayon * Math.sin(a) }
}

export function Exemple({ scene, etape }: { scene: Scene; etape: number }) {
  const { donnees, points, etapes, cadre = '0 0 320 260' } = scene
  const gestes = etapes[etape]!
  return (
    <Demonstration
      viewBox={cadre}
      duree={1500 + (gestes.length > 8 ? 900 : 1900) * gestes.length}
      description="Le geste montré sur une autre figure"
      legende="Exemple sur une autre figure."
    >
      {(t) => {
        const avance = phase(t, 0.08, 0.95) * gestes.length
        const rang = Math.min(gestes.length - 1, Math.floor(avance))
        const geste = gestes[rang]!
        // Le curseur s'arrête un instant entre deux gestes.
        const k = phase(avance - rang, 0.2, 0.95)
        return (
          <>
            <Traits
              traits={[...etapes.slice(0, etape).flat(), ...gestes.slice(0, rang), ...(k > 0 ? [partiel(geste, k)] : [])]}
            />
            <g className="donnees">
              {donnees.map((d, i) => (
                <TraitCrayon key={i} trait={d} zoom={1} />
              ))}
            </g>
            {points.map(({ nom, position: { x, y } }) => (
              <g key={nom} className="point" transform={`translate(${x} ${y})`}>
                <path d="M-5 -5L5 5M-5 5L5 -5" />
                <text x={-9} y={-10} textAnchor="end">
                  {nom}
                </text>
              </g>
            ))}
            {geste.type === 'arc' && <GuideCercle centre={geste.centre} sur={bout(geste, k)} entier />}
            <Curseur position={bout(geste, k)} />
          </>
        )
      }}
    </Demonstration>
  )
}

export const vers = (o: Point, q: Point, r: number, demi = 0.25) => arc(o, r, Math.atan2(q.y - o.y, q.x - o.x) - demi, 2 * demi)

function scenePerpendiculaire(): Scene {
  const d = segment({ x: 25, y: 175 }, { x: 295, y: 200 })
  const p = { x: 25 + 0.55 * 270, y: 175 + 0.55 * 25 }
  const c = cercle(p, 55)
  const [m, n] = intersections(c, d) as [Point, Point]
  const q = intersections(cercle(m, 95), cercle(n, 95)).sort((x, y) => x.y - y.y)[0]!
  return {
    donnees: [d],
    points: [{ nom: 'P', position: p }],
    reperes: [[m, n], [q], []],
    etapes: [[c], [vers(m, q, 95), vers(n, q, 95)], [segment(p, { x: p.x + 1.3 * (q.x - p.x), y: p.y + 1.3 * (q.y - p.y) }, 'fort')]],
  }
}

function sceneParallele(): Scene {
  const d = segment({ x: 15, y: 215 }, { x: 305, y: 195 })
  const p = { x: 125, y: 125 }
  const r = 105
  const c = cercle(p, r)
  const D = intersections(c, d).sort((x, y) => x.x - y.x)[0]!
  const E = intersections(cercle(D, r), d).sort((x, y) => y.x - x.x)[0]!
  const q = intersections(cercle(E, r), c).sort((x, y) => y.x - x.x)[0]!
  // L'arc de P va de D jusqu'au-delà du point cherché.
  const debut = Math.atan2(q.y - p.y, q.x - p.x) - 0.3
  const fin = Math.atan2(D.y - p.y, D.x - p.x) + 0.2
  return {
    donnees: [d],
    points: [{ nom: 'P', position: p }],
    reperes: [[D], [q], []],
    etapes: [[arc(p, r, debut, fin - debut)], [vers(D, E, r), vers(E, q, r)], [segment(p, q, 'fort')]],
  }
}

const PERPENDICULAIRE = scenePerpendiculaire()
const PARALLELE = sceneParallele()

export const DemonstrationPerpendiculaire = ({ etape }: { etape: number }) => <Exemple scene={PERPENDICULAIRE} etape={etape} />
export const DemonstrationParallele = ({ etape }: { etape: number }) => <Exemple scene={PARALLELE} etape={etape} />
export const MODELE_PERPENDICULAIRE = modeleDeScene(PERPENDICULAIRE)
export const MODELE_PARALLELE = modeleDeScene(PARALLELE)
