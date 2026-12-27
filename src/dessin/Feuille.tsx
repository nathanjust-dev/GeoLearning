import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { lireNombre } from '../calcul/calcul'
import { estDejaTrace } from '../geometrie/fusion'
import { EPSILON, cercle, distance, type Crayon, type Point, type Segment, type Trait } from '../geometrie/traits'
import {
  ajouterLigne,
  ajusterArbre,
  gommerArbre,
  lignesVisibles,
  modifierLigne,
  reprendre,
  supprimerLigne,
  traitsVisibles,
  type Arbre,
} from './arbre'
import { Cotation, type Cote } from './Cotation'
import {
  aLongueur,
  arcSuivi,
  pointsConstruits,
  suivreAngle,
  traitFini,
  viser,
  viserDepuis,
  viserPerpendiculaire,
  type Visee,
} from './croquis'
import { ecartTrait } from './gestes'
import { AngleDroit, Bulle, GuideCercle, GuideDroit, Marque } from './Guides'
import { BoutonIcone, type NomIcone } from './Icone'
import { MenuContextuel, type ActionMenu } from './MenuContextuel'
import { TraitCrayon } from './TraitCrayon'
import type { Dessin } from './useDessin'
import { VoletArbre } from './VoletArbre'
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

type OutilDeTrace = 'droite' | 'cercle' | 'arc' | 'perpendiculaire' | 'mesurer'
type Outil = 'selection' | OutilDeTrace | 'ajuster' | 'gomme' | 'main'

/** Tracé en cours : les points déjà cliqués, et ceux que l'élève a touches pour s'aligner. */
interface Trace {
  points: readonly Point[]
  survoles: readonly Point[]
}

/** Distances en pixels, donc indépendantes du zoom. */
const ACCROCHAGE = 12
const SEUIL_MOUVEMENT = 4
const RAYON_GOMME = 9
/** Écart sous lequel un trait est considéré comme désigné par la souris. */
const CONTACT = 10

/** Outils de croquis (décision D95). `pieces` : absent de la géométrie de base (décision D14). */
const OUTILS: { outil: Outil; nom: string; touche: string; lot: string; pieces?: boolean }[] = [
  { outil: 'selection', nom: 'Sélection', touche: 'S', lot: 'Tracer' },
  { outil: 'droite', nom: 'Droite', touche: 'D', lot: 'Tracer' },
  { outil: 'cercle', nom: 'Cercle', touche: 'C', lot: 'Tracer' },
  { outil: 'arc', nom: 'Arc', touche: 'A', lot: 'Tracer' },
  { outil: 'perpendiculaire', nom: 'Trait d’équerre', touche: 'E', lot: 'Tracer', pieces: true },
  { outil: 'ajuster', nom: 'Ajuster', touche: 'T', lot: 'Modifier' },
  { outil: 'gomme', nom: 'Gomme', touche: 'G', lot: 'Modifier' },
]
const DE_TRACE: readonly Outil[] = ['droite', 'cercle', 'arc', 'perpendiculaire', 'mesurer']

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
  nomsNeutres = false,
  verifier,
  children,
}: {
  donnees: Donnees
  dessin: Dessin
  reperes?: readonly Repere[]
  etiquettes?: readonly Etiquette[]
  /** Mesures, longueur imposée et trait perpendiculaire, réservés aux pièces (décisions D13 et D14). */
  outilsPieces?: boolean
  /** Résultat de calcul validé : il se place seul dans la case de longueur (décision D61). */
  longueurProposee?: { texte: string }
  /** Après un examen : on peut encore zoomer et se déplacer, mais plus dessiner. */
  verrouillee?: boolean
  /** Tracé correct, affiché sous celui de l'élève (décision D26). */
  correction?: readonly Trait[]
  /** En examen, l'arbre ne décrit pas les traits (décision D91). */
  nomsNeutres?: boolean
  /** Action du bouton « Vérifier », quand l'exercice le permet. */
  verifier?: () => void
  /** Volet de droite : énoncé, étapes, réponses. */
  children?: ReactNode
}) {
  const { arbre, enregistrer, annuler, retablir } = dessin
  const zone = useRef<SVGSVGElement>(null)
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 })
  const [vue, setVue] = useState<Vue | null>(null)
  const [outilChoisi, setOutil] = useState<Outil>('droite')
  const outil = verrouillee ? 'main' : outilChoisi
  const [crayon, setCrayon] = useState<Crayon>('fin')
  const [souris, setSouris] = useState<Point | null>(null)

  const [trace, setTrace] = useState<Trace | null>(null)
  /** Angle parcouru par la souris autour du centre, depuis le début de l'arc. */
  const [parcouru, setParcouru] = useState(0)
  /** Trait auquel le trait d'équerre est perpendiculaire. Il sert jusqu'à Échap. */
  const [base, setBase] = useState<Segment | null>(null)
  const [mesuree, setMesuree] = useState<{ a: Point; b: Point } | null>(null)

  /** Longueur ou rayon à reporter. `mm` garde la valeur exacte, `texte` ce qui est écrit. */
  const [longueur, setLongueur] = useState<{ texte: string; mm: number | null }>({ texte: '', mm: null })
  const [impose, setImpose] = useState(false)
  const imposee = impose ? longueur.mm : null

  const [choisi, setChoisi] = useState<number | null>(null)
  const [survole, setSurvole] = useState<number | null>(null)
  const [renomme, setRenomme] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; numero: number | null } | null>(null)
  const fermerMenu = useCallback(() => setMenu(null), [])
  const champLongueur = useRef<HTMLInputElement>(null)

  /** Seuls les traits visibles s'affichent, s'accrochent et se gomment. */
  const traits = useMemo(() => traitsVisibles(arbre), [arbre])
  const [gommage, setGommage] = useState<Arbre | null>(null)
  const glisse = useRef<{ type: 'vue'; ecran: Point; vue: Vue } | { type: 'gomme'; dernier: Point; arbre: Arbre } | null>(null)
  /** Bouton enfoncé pendant un tracé. `fini` : ce clic a déjà terminé quelque chose. */
  const appui = useRef<{ ecran: Point; bouge: boolean; fini: boolean } | null>(null)

  const fixes = useMemo(() => [...donnees.traits, ...(donnees.lignes ?? []).map((l) => l.trait)], [donnees])
  const tous = useMemo(() => [...fixes, ...traits], [fixes, traits])
  const points = useMemo(() => pointsConstruits(donnees.points.map((p) => p.position), tous), [donnees, tous])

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

  // Toujours la dernière version, pour ne brancher le clavier qu'une fois.
  const clavier = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    clavier.current = surTouche
  })
  useEffect(() => {
    const ecouter = (e: KeyboardEvent) => clavier.current(e)
    window.addEventListener('keydown', ecouter)
    return () => window.removeEventListener('keydown', ecouter)
  }, [])

  // Nouvel énoncé : rien ne doit rester du dessin précédent.
  useEffect(() => {
    setTrace(null)
    setBase(null)
    setMesuree(null)
    setImpose(false)
    setLongueur({ texte: '', mm: null })
  }, [donnees])

  useEffect(() => {
    if (longueurProposee) setLongueur({ texte: longueurProposee.texte, mm: lireLongueur(longueurProposee.texte) })
  }, [longueurProposee])

  function surTouche(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || verrouillee || menu) return
    const touche = e.key.toLowerCase()
    if (e.ctrlKey || e.metaKey) {
      if (touche === 'z' && !e.shiftKey) revenir(annuler)
      else if (touche === 'y' || touche === 'z') revenir(retablir)
      else return
      return e.preventDefault()
    }
    if (e.altKey) return
    const raccourci = OUTILS.find((o) => o.touche.toLowerCase() === touche)
    if (raccourci && (outilsPieces || !raccourci.pieces)) changerOutil(raccourci.outil)
    else if (touche === 'm') changerOutil('mesurer')
    else if (touche === 'escape') lacher()
    else if (touche === '1' || e.code === 'Digit1') setCrayon('fin')
    else if (touche === '2' || e.code === 'Digit2') setCrayon('fort')
    else if (touche === 'f') setVue(toutVoir(donnees, taille))
    else if (touche === 'i' && longueur.mm !== null) setImpose(!impose)
    else if (touche === 'l' && outilsPieces) champLongueur.current?.select()
    else if ((touche === 'delete' || touche === 'backspace') && choisi !== null) supprimer(choisi)
    else if (touche === 'f2' && choisi !== null) setRenomme(choisi)
    else if (touche === 'enter' && verifier && !(e.target instanceof HTMLButtonElement)) verifier()
    else return
    e.preventDefault()
  }

  /** Annuler ou rétablir pendant un tracé abandonne seulement ce tracé. */
  function revenir(action: () => void) {
    if (trace) abandonner()
    else if (!glisse.current) action()
  }

  /** Échap : abandonne le tracé, puis oublie le trait de référence, puis lâche l'outil. */
  function lacher() {
    if (trace || glisse.current) abandonner()
    else if (base || mesuree) changerOutil(outil)
    else if (outil !== 'selection') changerOutil('selection')
    else setChoisi(null)
  }

  function supprimer(numero: number) {
    enregistrer(supprimerLigne(arbre, numero))
    setChoisi(null)
    setSurvole(null)
  }

  /** Ligne de l'arbre dont un trait passe sous la souris. La plus récente l'emporte. */
  function ligneSous(p: Point, v: Vue): number | null {
    let meilleure: { numero: number; ecart: number } | null = null
    for (const l of lignesVisibles(arbre)) {
      const ecart = Math.min(...l.morceaux.map((t) => ecartTrait(p, t))) * v.zoom
      if (ecart <= CONTACT && (!meilleure || ecart <= meilleure.ecart + 0.01)) meilleure = { numero: l.numero, ecart }
    }
    return meilleure?.numero ?? null
  }

  function actionsDuMenu(numero: number | null): ActionMenu[] {
    const rang = arbre.lignes.findIndex((l) => l.numero === numero)
    const ligne = arbre.lignes[rang]
    if (!ligne) {
      return [
        ...(outil === 'selection' ? [] : [{ nom: 'Lâcher l’outil', touche: 'Échap', faire: () => changerOutil('selection') }]),
        { nom: 'Tout voir', touche: 'F', faire: () => setVue(toutVoir(donnees, taille)) },
        ...(arbre.reprise < arbre.lignes.length
          ? [{ nom: 'Reprendre à la fin', faire: () => enregistrer(reprendre(arbre, arbre.lignes.length)) }]
          : []),
      ]
    }
    return [
      { nom: 'Reprendre après ce trait', faire: () => enregistrer(reprendre(arbre, rang + 1)) },
      { nom: 'Reprendre avant ce trait', faire: () => enregistrer(reprendre(arbre, rang)) },
      {
        nom: ligne.cachee ? 'Montrer' : 'Cacher',
        faire: () => enregistrer(modifierLigne(arbre, ligne.numero, { cachee: !ligne.cachee })),
      },
      { nom: 'Renommer', touche: 'F2', faire: () => setRenomme(ligne.numero) },
      { nom: 'Supprimer', touche: 'Suppr', faire: () => supprimer(ligne.numero) },
    ]
  }

  function abandonner() {
    glisse.current = null
    appui.current = null
    setTrace(null)
    setGommage(null)
  }

  function changerOutil(nouveau: Outil) {
    abandonner()
    setOutil(nouveau)
    setBase(null)
    setMesuree(null)
  }

  // --- Tracé --------------------------------------------------------------------------

  /** La règle de la géométrie de base n'est pas graduée : on n'y impose que des rayons (D13). */
  const longueurDroite = outilsPieces ? imposee : null

  function viserAvecOutil(p: Point, v: Vue, angle: number): Visee {
    const rayon = ACCROCHAGE / v.zoom
    const [a, debut] = trace?.points ?? []
    const imposer = (vise: Visee, l: number | null): Visee =>
      l === null || !a || distance(a, vise.point) <= EPSILON ? vise : { ...vise, point: aLongueur(a, vise.point, l) }

    if (a && outil === 'droite') return imposer(viserDepuis(a, p, trace!.survoles, points, tous, rayon), longueurDroite)
    if (a && outil === 'perpendiculaire' && base) {
      return imposer(viserPerpendiculaire(a, base, p, points, tous, rayon), longueurDroite)
    }
    if (a && debut && outil === 'arc') {
      const r = distance(a, debut)
      const t = angleDepuis(a, debut) + angle
      return { point: { x: a.x + r * Math.cos(t), y: a.y + r * Math.sin(t) }, sorte: 'libre' }
    }
    const vise = viser(p, points, tous, rayon)
    return outil === 'arc' ? imposer(vise, imposee) : vise
  }

  /** Suit la souris autour du centre, en s'arrêtant sur un point construit du cercle. */
  function angleVers(p: Point, v: Vue): number {
    const [centre, debut] = trace?.points ?? []
    if (outil !== 'arc' || !centre || !debut || distance(p, centre) * v.zoom < 8) return parcouru
    const r = distance(centre, debut)
    const proche = viser(p, points, [], ACCROCHAGE / v.zoom)
    const but = proche.sorte === 'point' && Math.abs(distance(proche.point, centre) - r) <= EPSILON ? proche.point : p
    return suivreAngle(angleDepuis(centre, debut), parcouru, angleDepuis(centre, but))
  }

  /** Ce que donnerait un clic à cet endroit, ou null s'il manque encore un point. */
  function resultat(p: Point, v: Vue, angle: number): Trait[] | null {
    const [a, debut] = trace?.points ?? []
    if (outil === 'cercle' && !a && imposee !== null) return [cercle(p, imposee, crayon)]
    if (!a) return null
    if (outil === 'arc') {
      const t = debut && arcSuivi(a, distance(a, debut), angleDepuis(a, debut), angle, crayon)
      return t && t.etendue * t.rayon * v.zoom > SEUIL_MOUVEMENT ? [t] : null
    }
    if (distance(a, p) * v.zoom <= SEUIL_MOUVEMENT) return null
    if (outil === 'cercle') return [cercle(a, distance(a, p), crayon)]
    if (outil === 'droite' || outil === 'perpendiculaire') return traitFini(a, p, crayon, longueurDroite !== null)
    return null
  }

  /** Un clic : pose un point du tracé, ou le termine. Renvoie vrai si quelque chose est terminé. */
  function placer(libre: Point, v: Vue): boolean {
    if (outil === 'perpendiculaire' && !base) {
      const t = segmentSous(libre, tous, v)
      if (t) setBase(t)
      return true
    }
    const angle = angleVers(libre, v)
    const { point } = viserAvecOutil(libre, v, angle)
    const traces = resultat(point, v, angle)
    if (traces) {
      if (traces.some((t) => !estDejaTrace(traits, t))) {
        enregistrer(ajouterLigne(arbre, traces, outil === 'perpendiculaire'))
      }
      const rond = traces[0]!
      // Le dernier rayon reste disponible, comme un compas gardé ouvert (décision D11).
      if (rond.type === 'arc' && imposee === null && (!outilsPieces || longueur.mm === null)) retenir(rond.rayon)
      setTrace(null)
      return true
    }
    const a = trace?.points[0]
    if (a && distance(a, point) * v.zoom <= SEUIL_MOUVEMENT) return false
    if (a && outil === 'mesurer') {
      setMesuree({ a, b: point })
      retenir(distance(a, point))
      setTrace(null)
      return true
    }
    if (trace && trace.points.length >= 2) return false
    setMesuree(null)
    setParcouru(0)
    setTrace({ points: [...(trace?.points ?? []), point], survoles: [] })
    return false
  }

  const retenir = (mm: number) => setLongueur({ texte: arrondi(mm), mm })

  function commencer(e: PointerEvent<SVGSVGElement>) {
    if (!vue || glisse.current) return
    const ecran = positionEcran(e.currentTarget, e)
    const libre = versFeuille(vue, ecran)
    if (e.button === 1 || (e.button === 0 && outil === 'main')) {
      e.preventDefault()
      glisse.current = { type: 'vue', ecran, vue }
    } else if (e.button !== 0) {
      return
    } else if (outil === 'selection') {
      return setChoisi(ligneSous(libre, vue))
    } else if (outil === 'ajuster') {
      const coupe = ajusterArbre(arbre, libre, fixes, CONTACT / vue.zoom)
      if (coupe) enregistrer(coupe.arbre)
      return
    } else if (outil === 'gomme') {
      const reste = gommerArbre(arbre, libre, RAYON_GOMME / vue.zoom)
      setGommage(reste)
      glisse.current = { type: 'gomme', dernier: libre, arbre: reste }
    } else {
      appui.current = { ecran, bouge: false, fini: placer(libre, vue) }
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    setSouris(libre)
  }

  function bouger(e: PointerEvent<SVGSVGElement>) {
    if (!vue) return
    const ecran = positionEcran(e.currentTarget, e)
    const libre = versFeuille(vue, ecran)
    const g = glisse.current
    if (g?.type === 'vue') {
      return setVue({ zoom: g.vue.zoom, dx: g.vue.dx + ecran.x - g.ecran.x, dy: g.vue.dy + ecran.y - g.ecran.y })
    }
    setSouris(libre)
    if (g) {
      const rayon = RAYON_GOMME / vue.zoom
      const pas = Math.max(1, Math.ceil(distance(g.dernier, libre) / (rayon / 2)))
      for (let i = 1; i <= pas; i++) {
        const k = i / pas
        const centre = { x: g.dernier.x + k * (libre.x - g.dernier.x), y: g.dernier.y + k * (libre.y - g.dernier.y) }
        g.arbre = gommerArbre(g.arbre, centre, rayon)
      }
      g.dernier = libre
      return setGommage(g.arbre)
    }
    if (appui.current && distance(ecran, appui.current.ecran) > SEUIL_MOUVEMENT) appui.current.bouge = true
    if (!trace) return
    setParcouru(angleVers(libre, vue))
    const touche = outil === 'droite' ? viser(libre, points, [], ACCROCHAGE / vue.zoom) : null
    if (touche?.sorte === 'point' && !trace.survoles.includes(touche.point)) {
      setTrace({ ...trace, survoles: [...trace.survoles, touche.point] })
    }
  }

  /** Relâcher après avoir glissé vaut un clic : on trace aussi en maintenant le bouton (D89). */
  function terminer(e: PointerEvent<SVGSVGElement>) {
    const [g, a] = [glisse.current, appui.current]
    glisse.current = null
    appui.current = null
    if (g?.type === 'gomme') {
      enregistrer(g.arbre)
      setGommage(null)
    }
    if (vue && a?.bouge && !a.fini && trace) placer(versFeuille(vue, positionEcran(e.currentTarget, e)), vue)
  }

  // --- Affichage ----------------------------------------------------------------------

  const deTrace = DE_TRACE.includes(outil)
  const choixBase = outil === 'perpendiculaire' && !base
  const visee = vue && souris && deTrace && !choixBase ? viserAvecOutil(souris, vue, parcouru) : null
  const apercu = visee && vue ? resultat(visee.point, vue, parcouru) : null
  const baseVisee = vue && souris && choixBase ? segmentSous(souris, tous, vue) : base
  const coupe = vue && souris && outil === 'ajuster' ? ajusterArbre(arbre, souris, fixes, CONTACT / vue.zoom) : null
  const [depart, debutArc] = trace?.points ?? []
  const e = (p: Point) => versEcran(vue!, p)

  // Mesure en direct (décision D63), réservée aux pièces : la géométrie de base se fait sans mesurer.
  let mesure: { nom: string; symbole: string; valeur: number } | null = null
  if (visee && (outil === 'cercle' || outil === 'arc')) {
    const r = debutArc && depart ? distance(depart, debutArc) : (imposee ?? (depart && distance(depart, visee.point)))
    if (r) mesure = { nom: 'Rayon', symbole: 'R', valeur: r }
  } else if (visee && depart) {
    mesure = { nom: outil === 'mesurer' ? 'Écart' : 'Longueur', symbole: 'L', valeur: distance(depart, visee.point) }
  } else if (mesuree) {
    mesure = { nom: 'Écart', symbole: 'L', valeur: distance(mesuree.a, mesuree.b) }
  }
  const bulle = [
    visee && NOMS_VISEE[outil === 'perpendiculaire' && depart && visee.sorte === 'aligne' ? 'equerre' : visee.sorte],
    outilsPieces && visee && mesure && `${mesure.symbole} ${arrondi(mesure.valeur)}`,
    visee && imposee !== null && mesure && (outil === 'cercle' || outil === 'arc' || longueurDroite !== null) &&
      outil !== 'mesurer' && (outilsPieces ? 'imposé' : 'rayon gardé'),
  ].filter(Boolean)

  return (
    <div className="atelier">
      <div className="outils" role="toolbar" aria-label="Outils">
        {!verrouillee && (
          <>
            {['Tracer', 'Modifier'].map((lot) => (
              <Lot key={lot} nom={lot}>
                {OUTILS.filter((o) => o.lot === lot && (outilsPieces || !o.pieces)).map((o) => (
                  <BoutonIcone
                    key={o.outil}
                    icone={o.outil as NomIcone}
                    nom={o.nom}
                    touche={o.touche}
                    actif={outil === o.outil}
                    onClick={() => changerOutil(o.outil)}
                  />
                ))}
              </Lot>
            ))}
            <Lot nom="Type de trait">
              <BoutonIcone icone="fin" nom="Trait fin" touche="1" actif={crayon === 'fin'} onClick={() => setCrayon('fin')} />
              <BoutonIcone icone="fort" nom="Trait fort" touche="2" actif={crayon === 'fort'} onClick={() => setCrayon('fort')} />
            </Lot>
            <Lot nom={outilsPieces ? 'Longueur' : 'Écartement'}>
              <BoutonIcone
                icone="mesurer"
                nom={outilsPieces ? 'Mesurer' : 'Prendre un écartement'}
                touche="M"
                actif={outil === 'mesurer'}
                onClick={() => changerOutil('mesurer')}
              />
              {outilsPieces && (
                <input
                  ref={champLongueur}
                  className="longueur"
                  aria-label="Longueur (mm)"
                  title="Longueur ou rayon à reporter (L), puis Entrée pour l’imposer"
                  inputMode="decimal"
                  value={longueur.texte}
                  onChange={(ev) => setLongueur({ texte: ev.target.value, mm: lireLongueur(ev.target.value) })}
                  onKeyDown={(ev) => {
                    if (ev.key !== 'Enter' || longueur.mm === null) return
                    setImpose(true)
                    ev.currentTarget.blur()
                  }}
                />
              )}
              <BoutonIcone
                icone="imposer"
                nom={outilsPieces ? 'Imposer cette longueur' : 'Garder ce rayon'}
                touche="I"
                disabled={longueur.mm === null}
                actif={imposee !== null}
                onClick={() => setImpose(imposee === null)}
              />
            </Lot>
            <Lot nom="Historique">
              <BoutonIcone icone="annuler" nom="Annuler" touche="Ctrl + Z" disabled={!dessin.peutAnnuler && !trace} onClick={() => revenir(annuler)} />
              <BoutonIcone icone="retablir" nom="Rétablir" touche="Ctrl + Y" disabled={!dessin.peutRetablir} onClick={() => revenir(retablir)} />
            </Lot>
          </>
        )}
        <Lot nom="Vue">
          {!verrouillee && (
            <BoutonIcone
              icone="main"
              nom="Déplacer"
              touche="molette enfoncée"
              actif={outil === 'main'}
              onClick={() => changerOutil('main')}
            />
          )}
          <BoutonIcone icone="moins" nom="Zoom arrière" onClick={() => setVue((v) => v && zoomer(v, milieu(taille), 1 / 1.4))} />
          <BoutonIcone icone="plus" nom="Zoom avant" onClick={() => setVue((v) => v && zoomer(v, milieu(taille), 1.4))} />
          <BoutonIcone icone="tout" nom="Tout voir" touche="F" onClick={() => setVue(toutVoir(donnees, taille))} />
        </Lot>
        {verifier && (
          <Lot nom="Exercice">
            <BoutonIcone icone="verifier" nom="Vérifier le tracé" touche="Entrée" onClick={verifier} />
          </Lot>
        )}
      </div>

      <div className="corps">
        <VoletArbre
          arbre={arbre}
          changer={(a) => {
            abandonner()
            enregistrer(a)
          }}
          choisi={choisi}
          choisir={setChoisi}
          survoler={setSurvole}
          renomme={renomme}
          renommer={setRenomme}
          ouvrirMenu={(numero, x, y) => {
            setChoisi(numero)
            setMenu({ numero, x, y })
          }}
          neutre={nomsNeutres}
          avecMesures={outilsPieces}
          verrouille={verrouillee}
        />
        <svg
          ref={zone}
          className={`zone zone-${outil}`}
          onPointerDown={commencer}
          onPointerMove={bouger}
          onPointerUp={terminer}
          onPointerCancel={abandonner}
          onPointerLeave={() => !glisse.current && !appui.current && setSouris(null)}
          onContextMenu={(ev) => {
            ev.preventDefault()
            if (verrouillee || !vue) return
            if (trace || glisse.current) return abandonner()
            const numero = ligneSous(versFeuille(vue, positionEcran(ev.currentTarget, ev)), vue)
            setChoisi(numero)
            setMenu({ numero, x: ev.clientX, y: ev.clientY })
          }}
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
              {/* Repères de l'outil, sous les traits : ils montrent ce que le tracé suit. */}
              {baseVisee && <GuideDroit a={e(baseVisee.a)} b={e(baseVisee.b)} choisi={base !== null} />}
              {depart && visee?.repere && <GuideDroit a={e(depart)} b={e(visee.repere)} />}
              {depart && visee && (outil === 'cercle' || outil === 'arc') && (
                <GuideCercle centre={e(depart)} sur={e(visee.point)} entier={outil === 'arc'} />
              )}
              {base && depart && visee && outil === 'perpendiculaire' && (
                <AngleDroit pied={e(depart)} base={base} vers={e(visee.point)} />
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
                  {(gommage ? traitsVisibles(gommage) : traits).map((t, i) => (
                    <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                  ))}
                </g>
                <g className="selection" data-testid="selection">
                  {lignesVisibles(arbre)
                    .filter((l) => l.numero === choisi || l.numero === survole)
                    .flatMap((l) => l.morceaux)
                    .map((t, i) => (
                      <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                    ))}
                </g>
                <g data-testid="apercu">
                  {apercu?.map((t, i) => <TraitCrayon key={i} trait={t} zoom={vue.zoom} />)}
                </g>
                {coupe && (
                  <g className="a-retirer" data-testid="a-retirer">
                    <TraitCrayon trait={coupe.retire} zoom={vue.zoom} />
                  </g>
                )}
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

              {outil === 'mesurer' && depart && visee && <GuideDroit a={e(depart)} b={e(visee.point)} court />}
              {mesuree && (
                <g transform={`translate(${vue.dx} ${vue.dy})`} data-testid="cote-mesuree">
                  <Cotation cote={{ ...mesuree, decalage: 0, texte: outilsPieces ? arrondi(distance(mesuree.a, mesuree.b)) : '' }} zoom={vue.zoom} />
                </g>
              )}
              {trace?.points.map((p, i) => <Marque key={i} position={e(p)} sorte="libre" />)}
              {outil === 'gomme' && souris && (
                <circle className="gomme" cx={e(souris).x} cy={e(souris).y} r={RAYON_GOMME} />
              )}
              {visee && <Marque position={e(visee.point)} sorte={visee.sorte} />}
              {visee && bulle.length > 0 && <Bulle position={e(visee.point)} texte={bulle.join('  ·  ')} largeur={taille.largeur} />}
            </>
          )}
        </svg>
        {children && <aside className="panneau">{children}</aside>}
      </div>

      <div className="barre-etat">
        <p className="consigne" role="status">
          {consigne(outil, trace?.points.length ?? 0, { base: base !== null, imposee: imposee !== null, mesuree: mesuree !== null, outilsPieces })}
        </p>
        {outilsPieces && !verrouillee && (
          <p className="mesure" data-testid="mesure">
            {mesure ? (
              <>
                {mesure.nom} : <strong>{ecrireMesure(mesure.valeur)}</strong>
              </>
            ) : (
              'Mesure : commencez un trait ou un cercle'
            )}
          </p>
        )}
      </div>
      {menu && <MenuContextuel x={menu.x} y={menu.y} actions={actionsDuMenu(menu.numero)} fermer={fermerMenu} />}
    </div>
  )
}

/** Groupe d'icônes, avec son nom écrit dessous. */
function Lot({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div className="lot" role="group" aria-label={nom}>
      <div>{children}</div>
      <span aria-hidden="true">{nom}</span>
    </div>
  )
}

function ecrireMesure(mm: number): string {
  return `${arrondi(mm)}\u00a0mm`
}

/** Toujours un chiffre après la virgule, pour que l'affichage ne saute pas. */
const arrondi = (mm: number) =>
  mm.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })

function lireLongueur(texte: string): number | null {
  const n = lireNombre(texte)
  return n !== null && n > 0 ? n : null
}

/** Raison de l'accrochage, écrite près du curseur (décision D96). */
const NOMS_VISEE = { point: 'Point', aligne: 'Aligné', trait: 'Sur le trait', equerre: 'À 90°', libre: '' }

/** Trait droit désigné par la souris, donné ou tracé. */
function segmentSous(p: Point, traits: readonly Trait[], v: Vue): Segment | null {
  let meilleur: Segment | null = null
  let ecart = CONTACT / v.zoom
  for (const t of traits) {
    const d = ecartTrait(p, t)
    if (t.type === 'segment' && d <= ecart) [meilleur, ecart] = [t, d]
  }
  return meilleur
}

function consigne(
  outil: Outil,
  clics: number,
  etat: { base: boolean; imposee: boolean; mesuree: boolean; outilsPieces: boolean },
): string {
  const finir = 'Échap pour abandonner.'
  switch (outil) {
    case 'selection':
      return 'Cliquez un trait pour le choisir. Clic droit : cacher, renommer, supprimer ou reprendre à ce trait.'
    case 'ajuster':
      return 'Survolez un trait : la partie en rouge, entre deux croisements, disparaît au clic.'
    case 'gomme':
      return 'Maintenez le clic et frottez : seul le morceau touché s’efface.'
    case 'main':
      return 'Maintenez le clic pour déplacer la feuille. La molette règle le zoom.'
    case 'droite':
      if (clics === 0) return 'Cliquez le départ du trait.'
      if (etat.imposee && etat.outilsPieces) return `Longueur imposée : cliquez la direction. ${finir}`
      return `Cliquez l’arrivée. Pour dépasser un point sans dévier, survolez-le puis continuez. ${finir}`
    case 'cercle':
      if (etat.imposee) return 'Rayon imposé : cliquez le centre du cercle.'
      return clics === 0 ? 'Cliquez le centre du cercle.' : `Cliquez un point du cercle. ${finir}`
    case 'arc':
      if (clics === 0) return 'Cliquez le centre de l’arc.'
      if (clics === 1) return `Cliquez le début de l’arc, ${etat.imposee ? 'le rayon est imposé' : 'il fixe aussi le rayon'}. ${finir}`
      return `Tournez autour du centre, puis cliquez la fin. Un tour complet donne le cercle entier. ${finir}`
    case 'perpendiculaire':
      if (!etat.base) return 'Cliquez le trait auquel vous voulez être perpendiculaire.'
      return clics === 0 ? 'Cliquez le départ du trait. Échap pour changer de trait de référence.' : `Cliquez l’arrivée. ${finir}`
    case 'mesurer':
      if (clics > 0) return `Cliquez le second point. ${finir}`
      if (!etat.mesuree) return 'Cliquez deux points pour prendre leur écartement.'
      return etat.outilsPieces
        ? 'Mesure placée dans la case. Cliquez le cadenas (I) pour la reporter.'
        : 'Écartement pris. Cliquez le cadenas (I) pour le garder comme rayon.'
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
