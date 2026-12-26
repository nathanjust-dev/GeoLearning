import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ajouterTrait, estDejaTrace } from '../geometrie/fusion'
import { gommer } from '../geometrie/gomme'
import { toutesIntersections } from '../geometrie/intersections'
import { EPSILON, distance, segment, type Crayon, type Point, type Trait } from '../geometrie/traits'
import {
  accrocher,
  arcDeRotation,
  avanceSurRegle,
  commencerRotation,
  pointSurRegle,
  tourner,
  type Rotation,
} from './gestes'
import { Compas, PointeCrayon, Regle } from './Instruments'
import { TraitCrayon } from './TraitCrayon'
import type { Dessin } from './useDessin'
import { toutVoir, versEcran, versFeuille, zoomer, type Vue } from './vue'

/** Ce que l'exercice fournit au départ. L'élève ne peut pas l'effacer. */
export interface Donnees {
  largeur: number
  hauteur: number
  points: readonly { nom: string; position: Point }[]
  traits: readonly Trait[]
}

/** Endroit signalé par la correction. */
export type Repere = { type: 'point'; point: Point } | { type: 'trait'; trait: Trait }

type Outil = 'compas' | 'regle' | 'gomme' | 'main'

type Geste =
  | { type: 'deplacer'; ecran: Point; vue: Vue }
  | { type: 'poser-pointe' }
  | { type: 'regler' }
  | { type: 'tourner'; rotation: Rotation }
  | { type: 'poser-regle' }
  | { type: 'orienter-regle' }
  | { type: 'longer'; min: number; max: number }
  | { type: 'gommer'; dernier: Point; traits: readonly Trait[] }

/** Distances en pixels, donc indépendantes du zoom. */
const ACCROCHAGE = 12
const SEUIL_MOUVEMENT = 4
const RAYON_GOMME = 9

const OUTILS: { outil: Outil; nom: string }[] = [
  { outil: 'compas', nom: 'Compas' },
  { outil: 'regle', nom: 'Règle' },
  { outil: 'gomme', nom: 'Gomme' },
  { outil: 'main', nom: 'Déplacer' },
]

const AUCUN_REPERE: readonly Repere[] = []

export function Feuille({
  donnees,
  dessin,
  reperes = AUCUN_REPERE,
}: {
  donnees: Donnees
  dessin: Dessin
  reperes?: readonly Repere[]
}) {
  const { traits, enregistrer, annuler, retablir } = dessin
  const zone = useRef<SVGSVGElement>(null)
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 })
  const [vue, setVue] = useState<Vue | null>(null)
  const [outil, setOutil] = useState<Outil>('compas')
  const [crayon, setCrayon] = useState<Crayon>('fin')
  const [souris, setSouris] = useState<Point | null>(null)

  const [pointe, setPointe] = useState<Point | null>(null)
  const [ouverture, setOuverture] = useState<number | null>(null)
  const [regle, setRegle] = useState<{ a: Point; b: Point | null } | null>(null)

  const [apercu, setApercu] = useState<Trait | null>(null)
  const [gommage, setGommage] = useState<readonly Trait[] | null>(null)
  const geste = useRef<{ depart: Point; bouge: boolean; action: Geste } | null>(null)

  const points = useMemo(
    () => [
      ...donnees.points.map((p) => p.position),
      ...toutesIntersections([...donnees.traits, ...traits]),
    ],
    [donnees, traits],
  )

  useEffect(() => {
    const element = zone.current!
    const mesurer = () => {
      const t = { largeur: element.clientWidth, hauteur: element.clientHeight }
      setTaille(t)
      if (t.largeur > 0) setVue((v) => v ?? toutVoir(donnees, t))
    }
    const observateur = new ResizeObserver(mesurer)
    observateur.observe(element)
    const molette = (e: WheelEvent) => {
      e.preventDefault()
      const cran = e.deltaMode === 1 ? 16 : 1
      const curseur = positionEcran(element, e)
      setVue((v) => v && zoomer(v, curseur, Math.exp(-e.deltaY * cran * 0.0015)))
    }
    element.addEventListener('wheel', molette, { passive: false })
    return () => {
      observateur.disconnect()
      element.removeEventListener('wheel', molette)
    }
  }, [donnees])

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || geste.current) return
      const touche = e.key.toLowerCase()
      if (touche === 'z' && !e.shiftKey) annuler()
      else if (touche === 'y' || touche === 'z') retablir()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier)
  }, [annuler, retablir])

  function changerOutil(nouveau: Outil) {
    setOutil(nouveau)
    setRegle(null)
    setPointe(null)
  }

  // --- Gestes -------------------------------------------------------------------------

  function aimanter(p: Point, v: Vue): Point {
    return accrocher(p, points, ACCROCHAGE / v.zoom) ?? p
  }

  function commencer(e: PointerEvent<SVGSVGElement>) {
    if (!vue || geste.current) return
    const ecran = positionEcran(e.currentTarget, e)
    const libre = versFeuille(vue, ecran)
    const p = aimanter(libre, vue)
    let action: Geste

    if (e.button === 1 || e.button === 2 || outil === 'main') {
      action = { type: 'deplacer', ecran, vue }
    } else if (e.button !== 0) {
      return
    } else if (outil === 'gomme') {
      const restants = gommer(traits, libre, RAYON_GOMME / vue.zoom)
      setGommage(restants)
      action = { type: 'gommer', dernier: libre, traits: restants }
    } else if (outil === 'compas') {
      if (!pointe) {
        setPointe(p)
        action = { type: 'poser-pointe' }
      } else if (ouverture === null) {
        action = { type: 'regler' }
      } else {
        action = { type: 'tourner', rotation: commencerRotation(angleDepuis(pointe, libre)) }
      }
    } else if (!regle) {
      setRegle({ a: p, b: null })
      action = { type: 'poser-regle' }
    } else if (!regle.b) {
      action = { type: 'orienter-regle' }
    } else {
      const t = avanceSurRegle(libre, regle.a, regle.b, points, ACCROCHAGE / vue.zoom)
      action = { type: 'longer', min: t, max: t }
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    geste.current = { depart: ecran, bouge: false, action }
    setSouris(libre)
  }

  function bouger(e: PointerEvent<SVGSVGElement>) {
    if (!vue) return
    const ecran = positionEcran(e.currentTarget, e)
    const libre = versFeuille(vue, ecran)
    const g = geste.current
    if (g?.action.type === 'deplacer') {
      const { ecran: origine, vue: v } = g.action
      setVue({ zoom: v.zoom, dx: v.dx + ecran.x - origine.x, dy: v.dy + ecran.y - origine.y })
      return
    }
    setSouris(libre)
    if (!g) return
    if (distance(ecran, g.depart) > SEUIL_MOUVEMENT) g.bouge = true
    if (!g.bouge) return

    const { action } = g
    if (action.type === 'tourner' && pointe && ouverture !== null) {
      if (distance(ecran, versEcran(vue, pointe)) < 8) return
      action.rotation = tourner(action.rotation, angleDepuis(pointe, libre))
      setApercu(arcDeRotation(action.rotation, pointe, ouverture, crayon))
    } else if (action.type === 'longer' && regle?.b) {
      const t = avanceSurRegle(libre, regle.a, regle.b, points, ACCROCHAGE / vue.zoom)
      action.min = Math.min(action.min, t)
      action.max = Math.max(action.max, t)
      setApercu(
        action.max - action.min > EPSILON
          ? segment(
              pointSurRegle(action.min, regle.a, regle.b),
              pointSurRegle(action.max, regle.a, regle.b),
              crayon,
            )
          : null,
      )
    } else if (action.type === 'gommer') {
      const rayon = RAYON_GOMME / vue.zoom
      const pas = Math.max(1, Math.ceil(distance(action.dernier, libre) / (rayon / 2)))
      for (let i = 1; i <= pas; i++) {
        const k = i / pas
        const centre = {
          x: action.dernier.x + k * (libre.x - action.dernier.x),
          y: action.dernier.y + k * (libre.y - action.dernier.y),
        }
        action.traits = gommer(action.traits, centre, rayon)
      }
      action.dernier = libre
      setGommage(action.traits)
    }
  }

  function terminer(e: PointerEvent<SVGSVGElement>) {
    const g = geste.current
    if (!g || !vue) return
    geste.current = null
    const p = aimanter(versFeuille(vue, positionEcran(e.currentTarget, e)), vue)
    const { action, bouge } = g
    const assezLoin = (q: Point) => distance(p, q) * vue.zoom > SEUIL_MOUVEMENT

    if (action.type === 'poser-pointe') {
      if (bouge && ouverture === null && pointe && assezLoin(pointe)) setOuverture(distance(pointe, p))
    } else if (action.type === 'regler') {
      if (pointe && assezLoin(pointe)) setOuverture(distance(pointe, p))
    } else if (action.type === 'tourner') {
      if (!bouge) setPointe(p)
    } else if (action.type === 'poser-regle' || action.type === 'orienter-regle') {
      const visee = action.type === 'orienter-regle' || bouge
      if (visee && regle && assezLoin(regle.a)) setRegle({ a: regle.a, b: p })
    } else if (action.type === 'longer') {
      if (!bouge) setRegle({ a: p, b: null })
    } else if (action.type === 'gommer') {
      if (action.traits !== traits) enregistrer(action.traits)
    }
    if (apercu && !estDejaTrace(traits, apercu)) enregistrer(ajouterTrait(traits, apercu))
    setApercu(null)
    setGommage(null)
  }

  function abandonner() {
    geste.current = null
    setApercu(null)
    setGommage(null)
  }

  // --- Affichage ----------------------------------------------------------------------

  const cible = souris && vue && (outil === 'compas' || outil === 'regle') && !apercu
    ? accrocher(souris, points, ACCROCHAGE / vue.zoom)
    : null
  const vise = cible ?? souris

  let mine: Point | null = null
  if (outil === 'compas' && pointe && vise) {
    if (ouverture === null) mine = vise
    else {
      const angle = angleDepuis(pointe, souris!)
      mine = { x: pointe.x + ouverture * Math.cos(angle), y: pointe.y + ouverture * Math.sin(angle) }
    }
  }
  let crayonRegle: Point | null = null
  if (outil === 'regle' && regle?.b && souris && vue) {
    const t = avanceSurRegle(souris, regle.a, regle.b, points, ACCROCHAGE / vue.zoom)
    crayonRegle = pointSurRegle(t, regle.a, regle.b)
  }
  const e = (p: Point) => versEcran(vue!, p)

  return (
    <div className="atelier">
      <div className="outils" role="toolbar" aria-label="Outils">
        <div className="groupe">
          {OUTILS.map((o) => (
            <button
              key={o.outil}
              aria-pressed={outil === o.outil}
              onClick={() => changerOutil(o.outil)}
            >
              {o.nom}
            </button>
          ))}
        </div>
        <div className="groupe">
          <button aria-pressed={crayon === 'fin'} onClick={() => setCrayon('fin')}>
            Trait fin
          </button>
          <button aria-pressed={crayon === 'fort'} onClick={() => setCrayon('fort')}>
            Trait fort
          </button>
        </div>
        <div className="groupe">
          <button disabled={outil !== 'compas' || ouverture === null} onClick={() => setOuverture(null)}>
            Changer l’ouverture
          </button>
          <button disabled={!dessin.peutAnnuler} onClick={annuler}>
            Annuler
          </button>
          <button disabled={!dessin.peutRetablir} onClick={retablir}>
            Rétablir
          </button>
        </div>
        <div className="groupe">
          <button aria-label="Zoom arrière" onClick={() => setVue((v) => v && zoomer(v, milieu(taille), 1 / 1.4))}>
            −
          </button>
          <button aria-label="Zoom avant" onClick={() => setVue((v) => v && zoomer(v, milieu(taille), 1.4))}>
            +
          </button>
          <button onClick={() => setVue(toutVoir(donnees, taille))}>Tout voir</button>
        </div>
      </div>

      <p className="consigne" role="status">
        {consigne(outil, pointe !== null, ouverture !== null, regle)}
      </p>

      <svg
        ref={zone}
        className={`zone zone-${outil}`}
        onPointerDown={commencer}
        onPointerMove={bouger}
        onPointerUp={terminer}
        onPointerCancel={abandonner}
        onPointerLeave={() => !geste.current && setSouris(null)}
        onContextMenu={(ev) => ev.preventDefault()}
      >
        {vue && (
          <>
            <rect
              className="papier"
              x={vue.dx}
              y={vue.dy}
              width={donnees.largeur * vue.zoom}
              height={donnees.hauteur * vue.zoom}
            />
            {/* La règle est dessinée sous les traits, pour ne jamais cacher celui que l'on trace. */}
            {outil === 'regle' && regle && (regle.b ?? vise) && (
              <Regle a={e(regle.a)} b={e(regle.b ?? vise!)} crayon={crayonRegle && e(crayonRegle)} />
            )}
            <g transform={`translate(${vue.dx} ${vue.dy})`}>
              <g className="donnees">
                {donnees.traits.map((t, i) => (
                  <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                ))}
              </g>
              {/* Pendant un geste, le dessin affiché suit la gomme. */}
              <g data-testid="traits">
                {(gommage ?? traits).map((t, i) => (
                  <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                ))}
              </g>
              {apercu && <TraitCrayon trait={apercu} zoom={vue.zoom} />}
              <g className="reperes">
                {reperes.map((r, i) =>
                  r.type === 'trait' ? (
                    <TraitCrayon key={i} trait={r.trait} zoom={vue.zoom} />
                  ) : (
                    <circle key={i} cx={r.point.x * vue.zoom} cy={r.point.y * vue.zoom} r={15} />
                  ),
                )}
              </g>
            </g>
            {donnees.points.map(({ nom, position }) => (
              <g key={nom} className="point" transform={`translate(${e(position).x} ${e(position).y})`}>
                <path d="M-5 -5L5 5M-5 5L5 -5" />
                <text x={-9} y={-10} textAnchor="end">
                  {nom}
                </text>
              </g>
            ))}

            {crayonRegle && <PointeCrayon position={e(crayonRegle)} crayon={crayon} />}
            {outil === 'compas' && pointe && mine && (
              <Compas pointe={e(pointe)} mine={e(mine)} crayon={crayon} />
            )}
            {outil === 'gomme' && souris && (
              <circle className="gomme" cx={e(souris).x} cy={e(souris).y} r={RAYON_GOMME} />
            )}
            {cible && <circle className="cible" cx={e(cible).x} cy={e(cible).y} r={8} />}
          </>
        )}
      </svg>
    </div>
  )
}

function consigne(
  outil: Outil,
  pointePosee: boolean,
  ouvertureReglee: boolean,
  regle: { b: Point | null } | null,
): string {
  if (outil === 'gomme') return 'Maintenez le clic et frottez : seul le morceau touché s’efface.'
  if (outil === 'main') return 'Maintenez le clic pour déplacer la feuille. La molette règle le zoom.'
  if (outil === 'compas') {
    if (!pointePosee) return 'Cliquez pour poser la pointe du compas.'
    if (!ouvertureReglee) return 'Cliquez un deuxième point pour régler l’ouverture.'
    return 'Maintenez le clic et tournez pour tracer. Un simple clic déplace la pointe, l’ouverture reste réglée.'
  }
  if (!regle) return 'Cliquez un premier point contre lequel poser la règle.'
  if (!regle.b) return 'Cliquez un deuxième point pour orienter la règle.'
  return 'Maintenez le clic et longez la règle pour tracer. Un simple clic repose la règle ailleurs.'
}

function positionEcran(element: Element, e: { clientX: number; clientY: number }): Point {
  const cadre = element.getBoundingClientRect()
  return { x: e.clientX - cadre.left, y: e.clientY - cadre.top }
}

function angleDepuis(centre: Point, p: Point): number {
  return Math.atan2(p.y - centre.y, p.x - centre.x)
}

function milieu(taille: { largeur: number; hauteur: number }): Point {
  return { x: taille.largeur / 2, y: taille.hauteur / 2 }
}
