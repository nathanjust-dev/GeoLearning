import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ecrireNombre, lireNombre } from '../calcul/calcul'
import { ajouterTrait, estDejaTrace } from '../geometrie/fusion'
import { gommer } from '../geometrie/gomme'
import { toutesIntersections } from '../geometrie/intersections'
import { EPSILON, distance, segment, type Crayon, type Point, type Trait } from '../geometrie/traits'
import {
  accrocher,
  alignerSurTrait,
  arcDeRotation,
  avanceSurRegle,
  commencerRotation,
  perpendiculaire,
  petitTrait,
  pointSurRegle,
  tourner,
  type Rotation,
} from './gestes'
import { Cotation, type Cote } from './Cotation'
import { Compas, Equerre, PointeCrayon, Regle } from './Instruments'
import { TraitCrayon } from './TraitCrayon'
import type { Dessin } from './useDessin'
import { toutVoir, versEcran, versFeuille, zoomer, type Vue } from './vue'

/** Ce que l'exercice fournit au départ. L'élève ne peut pas l'effacer. */
export interface Donnees {
  largeur: number
  hauteur: number
  points: readonly { nom: string; position: Point }[]
  traits: readonly Trait[]
  /** Axes et arêtes cachées des vues. Les outils s'y accrochent comme aux autres traits. */
  lignes?: readonly { style: 'axe' | 'cache'; trait: Trait }[]
  cotes?: readonly Cote[]
}

/** Nom donné à un point que l'élève a construit. `vers` indique de quel côté écrire. */
export interface Etiquette {
  nom: string
  position: Point
  vers: Point
}

/** Endroit signalé par la correction. */
export type Repere = { type: 'point'; point: Point } | { type: 'trait'; trait: Trait }

type Outil = 'compas' | 'regle' | 'equerre' | 'gomme' | 'main'

type Geste =
  | { type: 'deplacer'; ecran: Point; vue: Vue }
  | { type: 'poser-pointe' }
  | { type: 'regler' }
  | { type: 'tourner'; rotation: Rotation }
  | { type: 'poser-regle' }
  | { type: 'orienter-regle' }
  | { type: 'poser-equerre' }
  | { type: 'orienter-equerre' }
  | { type: 'viser' }
  | { type: 'longer'; a: Point; b: Point; points: readonly Point[]; min: number; max: number }
  | { type: 'gommer'; dernier: Point; traits: readonly Trait[] }

/** Distances en pixels, donc indépendantes du zoom. */
const ACCROCHAGE = 12
const SEUIL_MOUVEMENT = 4
const RAYON_GOMME = 9

const OUTILS: { outil: Outil; nom: string }[] = [
  { outil: 'compas', nom: 'Compas' },
  { outil: 'regle', nom: 'Règle' },
  { outil: 'equerre', nom: 'Équerre' },
  { outil: 'gomme', nom: 'Gomme' },
  { outil: 'main', nom: 'Déplacer' },
]

const AUCUN_REPERE: readonly Repere[] = []
const AUCUN_TRAIT: readonly Trait[] = []
const AUCUNE_ETIQUETTE: readonly Etiquette[] = []

export function Feuille({
  donnees,
  dessin,
  reperes = AUCUN_REPERE,
  etiquettes = AUCUNE_ETIQUETTE,
  outilsPieces = false,
  longueurProposee,
  verrouillee = false,
  correction = AUCUN_TRAIT,
}: {
  donnees: Donnees
  dessin: Dessin
  reperes?: readonly Repere[]
  etiquettes?: readonly Etiquette[]
  /** Règle graduée, équerre et case de longueur, réservées aux pièces (décisions D13 et D14). */
  outilsPieces?: boolean
  /** Résultat de calcul validé : il se place seul dans la case de longueur (décision D61). */
  longueurProposee?: { texte: string }
  /** Après un examen : on peut encore zoomer et se déplacer, mais plus dessiner. */
  verrouillee?: boolean
  /** Tracé correct, affiché sous celui de l'élève (décision D26). */
  correction?: readonly Trait[]
}) {
  const { traits, enregistrer, annuler, retablir } = dessin
  const zone = useRef<SVGSVGElement>(null)
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 })
  const [vue, setVue] = useState<Vue | null>(null)
  const [outilChoisi, setOutil] = useState<Outil>('compas')
  const outil = verrouillee ? 'main' : outilChoisi
  const [crayon, setCrayon] = useState<Crayon>('fin')
  const [souris, setSouris] = useState<Point | null>(null)

  const [pointe, setPointe] = useState<Point | null>(null)
  const [ouverture, setOuverture] = useState<number | null>(null)
  const [regle, setRegle] = useState<{ a: Point; b: Point | null } | null>(null)
  const [equerre, setEquerre] = useState<{ a: Point; b: Point | null; visee: Point | null } | null>(null)
  const [saisie, setSaisie] = useState('')
  const [repere, setRepere] = useState<number | null>(null)

  const [apercu, setApercu] = useState<Trait | null>(null)
  const [gommage, setGommage] = useState<readonly Trait[] | null>(null)
  const geste = useRef<{ depart: Point; bouge: boolean; action: Geste } | null>(null)

  const fixes = useMemo(
    () => [...donnees.traits, ...(donnees.lignes ?? []).map((l) => l.trait)],
    [donnees],
  )
  const points = useMemo(
    () => [...donnees.points.map((p) => p.position), ...toutesIntersections([...fixes, ...traits])],
    [donnees, fixes, traits],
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
      if (!(e.ctrlKey || e.metaKey) || geste.current || verrouillee) return
      if (e.target instanceof HTMLInputElement) return
      const touche = e.key.toLowerCase()
      if (touche === 'z' && !e.shiftKey) annuler()
      else if (touche === 'y' || touche === 'z') retablir()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier)
  }, [annuler, retablir, verrouillee])

  useEffect(() => {
    if (longueurProposee) setSaisie(longueurProposee.texte)
  }, [longueurProposee])

  function changerOutil(nouveau: Outil) {
    setOutil(nouveau)
    setRegle(null)
    setEquerre(null)
    setPointe(null)
  }

  // La longueur saisie se reporte au choix avec le compas ou avec la règle (décision D3).
  const nombre = lireNombre(saisie)
  const longueur = nombre !== null && nombre > 0 ? nombre : null

  /** Compas bloqué sur la valeur de la case. Un second clic le libère (décision D62). */
  const compasRegle = outil === 'compas' && longueur !== null && ouverture === longueur

  function reglerCompas() {
    if (compasRegle) return libererCompas()
    changerOutil('compas')
    setOuverture(longueur)
  }

  function libererCompas() {
    setOuverture(null)
    setPointe(null)
  }

  function basculerRepere() {
    setRepere(repere === longueur ? null : longueur)
    if (outil !== 'regle') changerOutil('regle')
  }

  /** Points sur lesquels le crayon s'arrête le long de la règle, repère de longueur compris. */
  function pointsDeLaRegle(a: Point, b: Point): readonly Point[] {
    return outilsPieces && repere !== null ? [...points, a, pointSurRegle(repere, a, b)] : points
  }

  // --- Gestes -------------------------------------------------------------------------

  /** Vrai pendant la pose de la règle ou de la base de l'équerre, qui s'alignent sur les traits. */
  const enPose =
    (outil === 'regle' && !regle?.b) || (outil === 'equerre' && !equerre?.b)

  function trouverCible(p: Point, v: Vue, pose: boolean): { point: Point; surTrait: boolean } | null {
    const point = accrocher(p, points, ACCROCHAGE / v.zoom)
    if (point) return { point, surTrait: false }
    const aligne = pose ? alignerSurTrait(p, [...fixes, ...traits], ACCROCHAGE / v.zoom) : null
    return aligne && { point: aligne, surTrait: true }
  }

  function aimanter(p: Point, v: Vue, pose = enPose): Point {
    return trouverCible(p, v, pose)?.point ?? p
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
    } else if (outil === 'equerre') {
      if (!equerre) {
        setEquerre({ a: p, b: null, visee: null })
        action = { type: 'poser-equerre' }
      } else if (!equerre.b) {
        action = { type: 'orienter-equerre' }
      } else if (!equerre.visee) {
        action = { type: 'viser' }
      } else {
        const [a, b] = perpendiculaire(equerre.a, equerre.b, equerre.visee)
        action = commencerTrait(libre, a, b, [...points, a], vue)
      }
    } else if (!regle) {
      setRegle({ a: p, b: null })
      action = { type: 'poser-regle' }
    } else if (!regle.b) {
      action = { type: 'orienter-regle' }
    } else {
      action = commencerTrait(libre, regle.a, regle.b, pointsDeLaRegle(regle.a, regle.b), vue)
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
    } else if (action.type === 'longer') {
      const { a, b } = action
      const avance = avanceSurRegle(libre, a, b, action.points, ACCROCHAGE / vue.zoom)
      action.min = Math.min(action.min, avance)
      action.max = Math.max(action.max, avance)
      setApercu(
        action.max - action.min > EPSILON
          ? segment(pointSurRegle(action.min, a, b), pointSurRegle(action.max, a, b), crayon)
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
    } else if (action.type === 'poser-equerre' || action.type === 'orienter-equerre') {
      const visee = action.type === 'orienter-equerre' || bouge
      if (visee && equerre && assezLoin(equerre.a)) setEquerre({ a: equerre.a, b: p, visee: null })
    } else if (action.type === 'viser') {
      setEquerre((q) => q && { ...q, visee: p })
    } else if (action.type === 'longer' && !bouge) {
      if (outil === 'equerre') {
        setEquerre((q) => q && { ...q, visee: p })
      } else {
        const marque = repere !== null && outilsPieces ? pointSurRegle(repere, action.a, action.b) : null
        const clic = versFeuille(vue, positionEcran(e.currentTarget, e))
        if (marque && distance(clic, marque) * vue.zoom <= ACCROCHAGE) {
          const taille = Math.max(5, 16 / vue.zoom)
          const trait = petitTrait(marque, action.a, action.b, taille, crayon)
          if (!estDejaTrace(traits, trait)) enregistrer(ajouterTrait(traits, trait))
        } else {
          setRegle({ a: aimanter(clic, vue, true), b: null })
        }
      }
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

  const cible = souris && vue && outil !== 'gomme' && outil !== 'main' && !apercu
    ? trouverCible(souris, vue, enPose)
    : null
  const vise = cible?.point ?? souris

  let mine: Point | null = null
  if (outil === 'compas' && pointe && vise) {
    if (ouverture === null) mine = vise
    else {
      const angle = angleDepuis(pointe, souris!)
      mine = { x: pointe.x + ouverture * Math.cos(angle), y: pointe.y + ouverture * Math.sin(angle) }
    }
  }
  // Droite le long de laquelle le crayon peut tracer : bord de la règle ou de l'équerre.
  const viseeEquerre = equerre?.b ? (equerre.visee ?? vise) : null
  let bord: { a: Point; b: Point; points: readonly Point[] } | null = null
  let perpendiculaireVisee: [Point, Point] | null = null
  if (outil === 'regle' && regle?.b) {
    bord = { a: regle.a, b: regle.b, points: pointsDeLaRegle(regle.a, regle.b) }
  } else if (outil === 'equerre' && equerre?.b && viseeEquerre) {
    perpendiculaireVisee = perpendiculaire(equerre.a, equerre.b, viseeEquerre)
    if (equerre.visee) {
      const [a, b] = perpendiculaireVisee
      bord = { a, b, points: [...points, a] }
    }
  }
  let positionCrayon: Point | null = null
  if (bord && souris && vue) {
    const avance = avanceSurRegle(souris, bord.a, bord.b, bord.points, ACCROCHAGE / vue.zoom)
    positionCrayon = pointSurRegle(avance, bord.a, bord.b)
  }
  const e = (p: Point) => versEcran(vue!, p)

  // Mesure en direct (décision D63), réservée aux pièces : la géométrie de base se fait sans mesurer.
  let mesure: { nom: string; valeur: number } | null = null
  if (outil === 'compas' && pointe && vise) {
    mesure = { nom: 'Ouverture du compas', valeur: ouverture ?? distance(pointe, vise) }
  } else if (outil === 'compas' && ouverture !== null) {
    mesure = { nom: 'Ouverture du compas', valeur: ouverture }
  } else if (outil === 'regle' && regle && vise) {
    mesure = { nom: 'Depuis le zéro de la règle', valeur: distance(regle.a, positionCrayon ?? vise) }
  } else if (outil === 'equerre' && bord && positionCrayon) {
    mesure = { nom: 'Depuis le pied de l’équerre', valeur: distance(bord.a, positionCrayon) }
  }

  return (
    <div className="atelier">
      <div className="outils" role="toolbar" aria-label="Outils">
        {!verrouillee && (
          <>
            <div className="groupe">
              {OUTILS.filter((o) => outilsPieces || o.outil !== 'equerre').map((o) => (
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
              {outil === 'equerre' ? (
                <button disabled={!equerre} onClick={() => setEquerre(null)}>
                  Changer de droite
                </button>
              ) : (
                <button disabled={outil !== 'compas' || ouverture === null} onClick={libererCompas}>
                  Ouverture libre
                </button>
              )}
              <button disabled={!dessin.peutAnnuler} onClick={annuler}>
                Annuler
              </button>
              <button disabled={!dessin.peutRetablir} onClick={retablir}>
                Rétablir
              </button>
            </div>
          </>
        )}
        <div className="groupe">
          <button aria-label="Zoom arrière" onClick={() => setVue((v) => v && zoomer(v, milieu(taille), 1 / 1.4))}>
            −
          </button>
          <button aria-label="Zoom avant" onClick={() => setVue((v) => v && zoomer(v, milieu(taille), 1.4))}>
            +
          </button>
          <button onClick={() => setVue(toutVoir(donnees, taille))}>Tout voir</button>
        </div>
        {outilsPieces && !verrouillee && (
          <div className="groupe">
            <label className="longueur">
              Longueur (mm)
              <input
                inputMode="decimal"
                value={saisie}
                onChange={(ev) => {
                  setSaisie(ev.target.value)
                  // Un repère qui ne correspond plus à la case tromperait l'élève.
                  setRepere(null)
                }}
              />
            </label>
            <button disabled={longueur === null} aria-pressed={compasRegle} onClick={reglerCompas}>
              Régler le compas
            </button>
            <button
              disabled={longueur === null}
              aria-pressed={longueur !== null && repere === longueur}
              onClick={basculerRepere}
            >
              Repère sur la règle
            </button>
          </div>
        )}
      </div>

      <p className="consigne" role="status">
        {consigne({ outil, pointe, ouverture, regle, equerre, repere: outilsPieces ? repere : null })}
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
            {/* Règle et équerre sont dessinées sous les traits, pour ne jamais cacher celui que l'on trace. */}
            {outil === 'regle' && regle && (regle.b ?? vise) && (
              <Regle
                a={e(regle.a)}
                b={e(regle.b ?? vise!)}
                crayon={positionCrayon && e(positionCrayon)}
                graduation={outilsPieces ? { zoom: vue.zoom, repere } : undefined}
              />
            )}
            {outil === 'equerre' && equerre && (equerre.b ?? vise) && (
              <DroiteDeBase a={e(equerre.a)} b={e(equerre.b ?? vise!)} />
            )}
            {perpendiculaireVisee && equerre?.b && (
              <Equerre
                pied={e(perpendiculaireVisee[0])}
                base={{ x: equerre.b.x - equerre.a.x, y: equerre.b.y - equerre.a.y }}
                crayon={positionCrayon && e(positionCrayon)}
              />
            )}
            <g transform={`translate(${vue.dx} ${vue.dy})`}>
              <g className="donnees">
                {donnees.traits.map((t, i) => (
                  <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                ))}
                {donnees.lignes?.map((l, i) => (
                  <g key={i} className={`ligne-${l.style}`}>
                    <TraitCrayon trait={l.trait} zoom={vue.zoom} />
                  </g>
                ))}
                {donnees.cotes?.map((c) => <Cotation key={c.texte} cote={c} zoom={vue.zoom} />)}
              </g>
              <g className="correction" data-testid="correction">
                {correction.map((t, i) => (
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

            {etiquettes.map(({ nom, position, vers }) => (
              <g key={nom} className="point" data-testid={`etiquette-${nom}`}>
                <text
                  x={e(position).x + 17 * vers.x}
                  y={e(position).y + 17 * vers.y + 5}
                  textAnchor="middle"
                >
                  {nom}
                </text>
              </g>
            ))}

            {positionCrayon && <PointeCrayon position={e(positionCrayon)} crayon={crayon} />}
            {outil === 'compas' && pointe && mine && (
              <Compas pointe={e(pointe)} mine={e(mine)} crayon={crayon} />
            )}
            {outil === 'gomme' && souris && (
              <circle className="gomme" cx={e(souris).x} cy={e(souris).y} r={RAYON_GOMME} />
            )}
            {cible && (
              <circle
                className="cible"
                cx={e(cible.point).x}
                cy={e(cible.point).y}
                r={cible.surTrait ? 3 : 8}
              />
            )}
          </>
        )}
      </svg>
      {outilsPieces && !verrouillee && (
        <p className="mesure" data-testid="mesure">
          {mesure ? (
            <>
              {mesure.nom} : <strong>{ecrireMesure(mesure.valeur)}</strong>
            </>
          ) : (
            'Mesure : posez le compas ou la règle'
          )}
        </p>
      )}
    </div>
  )
}

/** Toujours un chiffre après la virgule, pour que l'affichage ne saute pas. */
function ecrireMesure(mm: number): string {
  return `${mm.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })}\u00a0mm`
}

/** Droite sur laquelle glisse l'équerre, prolongée en pointillé. */
function DroiteDeBase({ a, b }: { a: Point; b: Point }) {
  const n = distance(a, b)
  if (n < 1) return null
  const k = 3000 / n
  const [dx, dy] = [(b.x - a.x) * k, (b.y - a.y) * k]
  return <line className="base" x1={a.x - dx} y1={a.y - dy} x2={a.x + dx} y2={a.y + dy} />
}

function commencerTrait(p: Point, a: Point, b: Point, points: readonly Point[], vue: Vue): Geste {
  const avance = avanceSurRegle(p, a, b, points, ACCROCHAGE / vue.zoom)
  return { type: 'longer', a, b, points, min: avance, max: avance }
}

function consigne(etat: {
  outil: Outil
  pointe: Point | null
  ouverture: number | null
  regle: { b: Point | null } | null
  equerre: { b: Point | null; visee: Point | null } | null
  repere: number | null
}): string {
  const { outil, pointe, ouverture, regle, equerre, repere } = etat
  switch (outil) {
    case 'gomme':
      return 'Maintenez le clic et frottez : seul le morceau touché s’efface.'
    case 'main':
      return 'Maintenez le clic pour déplacer la feuille. La molette règle le zoom.'
    case 'compas':
      if (!pointe) {
        return ouverture === null
          ? 'Cliquez pour poser la pointe du compas.'
          : 'L’ouverture est bloquée. Cliquez pour poser la pointe, ou « Ouverture libre » pour la changer.'
      }
      if (ouverture === null) return 'Cliquez un deuxième point pour régler l’ouverture.'
      return 'Maintenez le clic et tournez pour tracer. Un simple clic déplace la pointe. « Ouverture libre » change l’écartement.'
    case 'equerre':
      if (!equerre) return 'Cliquez un premier point de la droite sur laquelle poser l’équerre.'
      if (!equerre.b) return 'Cliquez un deuxième point de cette droite.'
      if (!equerre.visee) return 'L’équerre glisse le long de la droite. Cliquez le point où la placer.'
      return 'Maintenez le clic et longez l’équerre pour tracer. Un simple clic la place à un autre point.'
    case 'regle':
      if (!regle) {
        return repere === null
          ? 'Cliquez un premier point contre lequel poser la règle.'
          : `Cliquez le point de départ de la mesure : le zéro de la règle s’y place. Repère à ${ecrireNombre(repere, 2)} mm.`
      }
      if (!regle.b) return 'Cliquez un deuxième point pour orienter la règle.'
      return repere === null
        ? 'Maintenez le clic et longez la règle pour tracer. Un simple clic repose la règle ailleurs.'
        : 'Le crayon s’arrête sur le repère. Cliquez dessus pour le marquer d’un petit trait.'
  }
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
