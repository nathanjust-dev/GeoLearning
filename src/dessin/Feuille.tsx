import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { lireCote } from '../calcul/calcul'
import { estDejaTrace } from '../geometrie/fusion'
import { bouts } from '../geometrie/prolonger'
import {
  EPSILON,
  TOUR,
  cercle,
  courbe,
  distance,
  normaliserAngle,
  segment,
  type Crayon,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'
import {
  ajouterLigne,
  ajouterPoint,
  ajusterArbre,
  lignesVisibles,
  modifierLigne,
  prolongerArbre,
  reprendre,
  saisirBout,
  supprimerLigne,
  traitsVisibles,
  type Genre,
  type Poignee,
} from './arbre'
import { ChampCote } from './ChampCote'
import { CoteRayon, Cotation, type Cote } from './Cotation'
import { coteDe, cotesDonnees, nomCote, porteur, valeursNommees, type DonneeCotee } from './cotes'
import { Entete } from './Entete'
import {
  aLongueur,
  arcSuivi,
  centres,
  droiteEntiere,
  pointsConstruits,
  suivreAngle,
  traitFini,
  viser,
  viserDepuis,
  viserPerpendiculaire,
  type Visee,
} from './croquis'
import { ecartTrait } from './gestes'
import { AngleDroit, Bulle, GuideAngle, GuideCercle, GuideDroit, Marque } from './Guides'
import { BoutonIcone, Icone } from './Icone'
import { MenuContextuel, type ActionMenu } from './MenuContextuel'
import { appuyer, appuyerEquerre, estLibre, type Appui, type Ecart, type Suivi } from './suivi'
import { coter, delier, lier, reduire, rendreEntier, viserReduction } from './modifier'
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

type OutilDeTrace =
  'courbe' | 'point' | 'segment' | 'droite' | 'cercle' | 'arc' | 'perpendiculaire' | 'mesurer' | 'angle'
type Outil = 'selection' | OutilDeTrace | 'ajuster' | 'reduire' | 'prolonger' | 'lier' | 'coter' | 'effacer' | 'main'

/** Tracé en cours : les points déjà cliqués, et ceux que l'élève a survolés pour s'aligner. */
interface Trace {
  points: readonly Point[]
  survoles: readonly Point[]
  /** Cote tapée au clavier avant le clic suivant (décision D121). */
  frappe?: string
  /** Rayon tapé ou imposé au second clic de l'outil Arc, et l'ouverture reportée s'il en vient. */
  impose?: boolean
  ecart?: Ecart
  /** Chiffres tapés avec Maj ou au pavé numérique : « - » est alors un vrai signe, même sur un clavier français. */
  litteral?: boolean
}

/** Outils dont on peut taper la longueur ou le rayon, une fois le premier point posé. */
const A_COTE: readonly Outil[] = ['segment', 'perpendiculaire', 'cercle', 'arc']
/** Place prise par les volets, qui flottent au-dessus du dessin (décision D120). Voir style.css. */
const VOLETS = { arbre: 270, panneau: 304 }
/** L'élève retrouve ses volets comme il les a laissés, d'un niveau à l'autre. */
const volets = { arbre: false, panneau: true }

/** Distances en pixels, donc indépendantes du zoom. */
const ACCROCHAGE = 12
const SEUIL_MOUVEMENT = 4
/** Écart sous lequel un trait est considéré comme désigné par la souris. */
const CONTACT = 10

interface FicheOutil {
  outil: Outil
  nom: string
  court: string
  touche: string
  lot: string
  aide: string
  /** Absent de la géométrie de base, qui se construit sans mesurer (décisions D13 et D14). */
  pieces?: boolean
}

/** Outils de croquis (décision D95). Aucun ne construit à la place de l'élève (décision D9). */
const OUTILS: FicheOutil[] = [
  {
    outil: 'selection',
    nom: 'Sélection',
    court: 'Sélection',
    touche: 'V',
    lot: 'Choisir',
    aide: 'Choisir un trait pour le cacher, le renommer ou le supprimer.',
  },
  {
    outil: 'point',
    nom: 'Point',
    court: 'Point',
    touche: 'P',
    lot: 'Tracer',
    aide: 'Marquer un repère, auquel les autres outils s’accrochent.',
  },
  {
    outil: 'segment',
    nom: 'Segment',
    court: 'Segment',
    touche: 'S',
    lot: 'Tracer',
    aide: 'Un trait droit, d’un point à un autre.',
  },
  {
    outil: 'droite',
    nom: 'Droite',
    court: 'Droite',
    touche: 'D',
    lot: 'Tracer',
    aide: 'Une droite par deux points, prolongée jusqu’aux bords de la feuille.',
  },
  {
    outil: 'cercle',
    nom: 'Cercle',
    court: 'Cercle',
    touche: 'C',
    lot: 'Tracer',
    aide: 'Un cercle entier : son centre, puis un point du cercle.',
  },
  {
    outil: 'arc',
    nom: 'Arc',
    court: 'Arc',
    touche: 'A',
    lot: 'Tracer',
    aide: 'Une partie de cercle, comme un coup de compas : centre, début, fin.',
  },
  {
    outil: 'courbe',
    nom: 'Courbe',
    court: 'Courbe',
    touche: 'B',
    lot: 'Tracer',
    aide: 'Relier au moins trois points construits par une courbe lisse, comme au pistolet.',
    pieces: true,
  },
  {
    outil: 'perpendiculaire',
    nom: 'Trait d’équerre',
    court: 'Équerre',
    touche: 'E',
    lot: 'Tracer',
    aide: 'Un trait à 90° d’un trait déjà présent.',
    pieces: true,
  },
  {
    outil: 'ajuster',
    nom: 'Ajuster',
    court: 'Ajuster',
    touche: 'T',
    lot: 'Modifier',
    aide: 'Retirer la partie d’un trait comprise entre deux croisements.',
  },
  {
    outil: 'reduire',
    nom: 'Réduire aux croisements',
    court: 'Réduire',
    touche: 'N',
    lot: 'Modifier',
    aide: 'Ne garder d’un cercle ou d’un trait que de petits morceaux, aux croisements cliqués.',
  },
  {
    outil: 'prolonger',
    nom: 'Prolonger',
    court: 'Prolonger',
    touche: 'R',
    lot: 'Modifier',
    aide: 'Allonger ou raccourcir un trait par un bout, sans le dévier.',
  },
  {
    outil: 'effacer',
    nom: 'Effacer',
    court: 'Effacer',
    touche: 'G',
    lot: 'Modifier',
    aide: 'Supprimer un trait entier ou un point.',
  },
  {
    outil: 'coter',
    nom: 'Coter',
    court: 'Coter',
    touche: 'K',
    lot: 'Coter',
    aide: 'Afficher le rayon ou la longueur d’un trait. Sur vos traits, la cote se change.',
  },
  {
    outil: 'lier',
    nom: 'Lier les cotes',
    court: 'Lier',
    touche: 'U',
    lot: 'Coter',
    aide: 'Donner la même cote à plusieurs traits. Changer l’une change ensuite les autres.',
  },
]
const MESURER: FicheOutil = {
  outil: 'mesurer',
  nom: 'Mesurer',
  court: 'Mesurer',
  touche: 'M',
  lot: 'Mesurer',
  aide: 'La distance entre deux points. Elle se place dans la case.',
  pieces: true,
}
const ECARTEMENT: FicheOutil = {
  outil: 'mesurer',
  nom: 'Prendre un écartement',
  court: 'Écartement',
  touche: 'M',
  lot: 'Écartement',
  aide: 'Prendre l’ouverture du compas entre deux points, sans la chiffrer.',
}
const ANGLE: FicheOutil = {
  outil: 'angle',
  nom: 'Mesurer un angle',
  court: 'Angle',
  touche: 'O',
  lot: 'Mesurer',
  aide: 'L’angle entre deux directions : sommet, premier côté, second côté.',
  pieces: true,
}
const DEPLACER: FicheOutil = {
  outil: 'main',
  nom: 'Déplacer',
  court: 'Déplacer',
  touche: 'molette enfoncée',
  lot: 'Vue',
  aide: 'Faire glisser la feuille.',
}

const DE_TRACE: readonly Outil[] = [
  'point',
  'segment',
  'droite',
  'cercle',
  'arc',
  'courbe',
  'perpendiculaire',
  'mesurer',
  'angle',
]
/** Outils qui suivent un alignement, et ceux dont on peut imposer la longueur. */
const ALIGNES: readonly Outil[] = ['segment', 'droite']
const GENRES: Partial<Record<Outil, Genre>> = {
  segment: 'segment',
  droite: 'droite',
  perpendiculaire: 'equerre',
  cercle: 'rond',
  arc: 'rond',
  courbe: 'courbe',
}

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
  reussite = AUCUN_TRAIT,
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
  /** Figure réussie, mise en couleur comme sur le modèle (décision D126). */
  reussite?: readonly Trait[]
  /** En examen, l'arbre ne décrit pas les traits (décision D91). */
  nomsNeutres?: boolean
  /** Action du bouton « Vérifier », quand l'exercice le permet. */
  verifier?: () => void
  /** Volet de droite : énoncé, étapes, réponses. */
  children?: ReactNode
}) {
  const { arbre, enregistrer, annuler, retablir } = dessin
  const entete = useContext(Entete)
  const zone = useRef<SVGSVGElement>(null)
  const [taille, setTaille] = useState({ largeur: 0, hauteur: 0 })
  /** Vue choisie à la molette. Sans elle, toute la feuille reste visible, même si un volet s'ouvre. */
  const [vueChoisie, setVue] = useState<Vue | null>(null)
  const [arbreOuvert, setArbreOuvert] = useState(volets.arbre)
  const [panneauOuvert, setPanneauOuvert] = useState(volets.panneau)
  useEffect(
    () => void Object.assign(volets, { arbre: arbreOuvert, panneau: panneauOuvert }),
    [arbreOuvert, panneauOuvert],
  )
  const avecPanneau = !!children
  const vueEntiere = useMemo(
    () => (taille.largeur > 0 ? entreVolets(donnees, taille, arbreOuvert, panneauOuvert && avecPanneau) : null),
    [donnees, taille, arbreOuvert, panneauOuvert, avecPanneau],
  )
  const vue = vueChoisie ?? vueEntiere
  const [outilChoisi, setOutil] = useState<Outil>('segment')
  const outil = verrouillee ? 'main' : outilChoisi
  const outils = [...OUTILS, ...(outilsPieces ? [MESURER, ANGLE] : [ECARTEMENT])].filter(
    (o) => outilsPieces || !o.pieces,
  )
  const [crayon, setCrayon] = useState<Crayon>('fin')
  const [souris, setSouris] = useState<Point | null>(null)

  const [trace, setTrace] = useState<Trace | null>(null)
  /** Angle parcouru par la souris autour du centre, depuis le début de l'arc. */
  const [parcouru, setParcouru] = useState(0)
  /** Trait auquel le trait d'équerre est perpendiculaire. Il sert jusqu'à Échap. */
  const [base, setBase] = useState<Segment | null>(null)
  const [mesuree, setMesuree] = useState<{ a: Point; b: Point } | null>(null)

  const [angleMesure, setAngleMesure] = useState<readonly [Point, Point, Point] | null>(null)
  /** Bout de trait saisi par l'outil « Prolonger ». */
  const [saisie, setSaisie] = useState<Poignee | null>(null)

  /** Longueur ou rayon à reporter. `mm` garde la valeur exacte, `texte` ce qui est écrit. */
  const [longueur, setLongueur] = useState<{ texte: string; mm: number | null; ecart?: Ecart }>({ texte: '', mm: null })
  const [impose, setImpose] = useState(false)
  /** Un cercle se cote par son rayon ou son diamètre, avec la touche Tab. */
  const [diametre, setDiametre] = useState(false)
  const rond = outilChoisi === 'cercle' || outilChoisi === 'arc'
  const enDiametre = rond && diametre
  /** Cotes des données et des traits, utilisables dans un calcul. En géométrie de base, on ne mesure pas (D13). */
  const cotables = useMemo(
    () => (outilsPieces ? cotesDonnees(donnees.traits, donnees.points) : []),
    [donnees, outilsPieces],
  )
  const valeurs = useMemo(() => (outilsPieces ? valeursNommees(cotables, arbre) : {}), [cotables, arbre, outilsPieces])
  const peutTaper = A_COTE.includes(outil) && trace?.points.length === 1
  const lue = peutTaper && trace.frappe ? lireCote(trace.frappe, valeurs) : null
  const tapee = lue === null ? null : enDiametre ? lue / 2 : lue
  /** La cote tapée passe avant la longueur imposée. */
  const imposee = tapee ?? (impose ? longueur.mm : null)

  const [choisi, setChoisi] = useState<number | null>(null)
  const [survole, setSurvole] = useState<number | null>(null)
  const [renomme, setRenomme] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; numero: number | null } | null>(null)
  /** Ligne dont la cote est ouverte sur la feuille. */
  const [editee, setEditee] = useState<number | null>(null)
  /** Trait qui garde sa cote, avec l'outil « Lier ». */
  const [premier, setPremier] = useState<number | null>(null)
  const fermerMenu = useCallback(() => setMenu(null), [])
  const champLongueur = useRef<HTMLInputElement>(null)

  /** Seuls les traits visibles s'affichent, s'accrochent et se modifient. */
  const traits = useMemo(() => traitsVisibles(arbre), [arbre])
  const glisse = useRef<{ ecran: Point; vue: Vue } | null>(null)
  /** Bouton enfoncé pendant un tracé. `fini` : ce clic a déjà terminé quelque chose. */
  const appui = useRef<{ ecran: Point; bouge: boolean; fini: boolean } | null>(null)

  const donnes = useMemo(() => donnees.points.map((q) => q.position), [donnees])
  const fixes = useMemo(() => [...donnees.traits, ...(donnees.lignes ?? []).map((l) => l.trait)], [donnees])
  const tous = useMemo(() => [...fixes, ...traits], [fixes, traits])
  /** Points placés et centres : on s'y accroche, mais ils ne prouvent aucune construction (D103, D105). */
  const places = useMemo(() => lignesVisibles(arbre).filter((l) => l.point), [arbre])
  const milieux = useMemo(() => centres(traits), [traits])
  const points = useMemo(
    () => [
      ...pointsConstruits(
        donnees.points.map((p) => p.position),
        tous,
      ),
      ...milieux,
      ...places.map((l) => l.point!),
    ],
    [donnees, tous, milieux, places],
  )

  const changerVue = useRef((_: (v: Vue) => Vue) => {})
  useEffect(() => {
    changerVue.current = (changer) => setVue((v) => (v ?? vueEntiere) && changer((v ?? vueEntiere)!))
  }, [vueEntiere])
  useEffect(() => {
    const element = zone.current!
    const mesurer = () => {
      setTaille({ largeur: element.clientWidth, hauteur: element.clientHeight })
    }
    const observateur = new ResizeObserver(mesurer)
    observateur.observe(element)
    const molette = (e: WheelEvent) => {
      e.preventDefault()
      const cran = e.deltaMode === 1 ? 16 : 1
      const curseur = positionEcran(element, e)
      changerVue.current((v) => zoomer(v, curseur, Math.exp(-e.deltaY * cran * 0.0015)))
    }
    element.addEventListener('wheel', molette, { passive: false })
    return () => {
      observateur.disconnect()
      element.removeEventListener('wheel', molette)
    }
  }, [])

  // Toujours la dernière version, pour ne brancher le clavier qu'une fois.
  const clavier = useRef<(e: KeyboardEvent) => void>(() => {})
  // Avant la touche suivante, même tapée très vite.
  useLayoutEffect(() => {
    clavier.current = surTouche
  })
  useEffect(() => {
    const ecouter = (e: KeyboardEvent) => clavier.current(e)
    window.addEventListener('keydown', ecouter)
    return () => window.removeEventListener('keydown', ecouter)
  }, [])

  // Le bilan d'examen s'affiche dans le volet de consigne.
  useEffect(() => {
    if (verrouillee) setPanneauOuvert(true)
  }, [verrouillee])

  // Nouvel énoncé : rien ne doit rester du dessin précédent.
  useEffect(() => {
    setVue(null)
    setTrace(null)
    setSaisie(null)
    setBase(null)
    setMesuree(null)
    setAngleMesure(null)
    setImpose(false)
    setPremier(null)
    setEditee(null)
    setLongueur({ texte: '', mm: null })
  }, [donnees])

  useEffect(() => {
    if (longueurProposee) setLongueur({ texte: longueurProposee.texte, mm: lireCote(longueurProposee.texte) })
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
    if (peutTaper && taper(e, touche)) return e.preventDefault()
    const raccourci = outils.find((o) => o.touche.toLowerCase() === touche)
    if (raccourci) changerOutil(raccourci.outil)
    else if (touche === 'escape') lacher()
    else if (touche === 'enter' && outil === 'courbe' && trace && trace.points.length >= 3) finirCourbe(trace.points)
    else if (touche === 'f') setVue(null)
    else if (touche === 'i' && longueur.mm !== null) setImpose(!impose)
    else if (touche === 'l' && outilsPieces) champLongueur.current?.select()
    else if ((touche === 'delete' || touche === 'backspace') && choisi !== null) supprimer(choisi)
    else if (touche === 'f2' && choisi !== null) setRenomme(choisi)
    else if (touche === 'enter' && verifier && !(e.target instanceof HTMLButtonElement)) controler()
    else return
    e.preventDefault()
  }

  /** Écrit la cote du tracé en cours, sans passer par une case. Renvoie vrai si la touche a servi. */
  function taper(e: KeyboardEvent, touche: string): boolean {
    const frappe = trace!.frappe ?? ''
    const litteral = trace!.litteral || /^\d$/.test(e.key)
    const changer = (texte: string) =>
      setTrace({ ...trace!, frappe: texte || undefined, litteral: texte ? litteral : undefined })
    const signe = signeDe(e, frappe, !!trace!.litteral, outilsPieces)
    if (signe === ',') {
      if (!/,\d*$/.test(frappe)) changer(`${/\d$/.test(frappe) ? frappe : `${frappe}0`},`)
    } else if (signe) {
      if (frappe.length < 40) changer(frappe + signe)
    } else if (touche === 'tab' && rond) setDiametre(!diametre)
    else if (!frappe) return false
    else if (touche === 'backspace') changer(frappe.slice(0, -1))
    else if (touche === 'escape') changer('')
    else if (touche === 'enter') {
      if (tapee !== null && vue) placer(souris ?? trace!.points[0]!, vue)
    } else return false
    return true
  }

  /** La réponse s'écrit dans le volet de consigne : il doit être ouvert. */
  function controler() {
    setPanneauOuvert(true)
    verifier?.()
  }

  /** Annuler ou rétablir pendant un tracé abandonne seulement ce tracé. */
  function revenir(action: () => void) {
    if (trace || saisie) abandonner()
    else if (!glisse.current) action()
  }

  /** Échap : abandonne le tracé, puis oublie le trait de référence, puis lâche l'outil. */
  function lacher() {
    if (trace || saisie || glisse.current) abandonner()
    else if (base || mesuree || angleMesure || premier !== null) changerOutil(outil)
    else if (outil !== 'selection') changerOutil('selection')
    else setChoisi(null)
  }

  function supprimer(numero: number) {
    enregistrer(supprimerLigne(arbre, numero))
    setChoisi(null)
    setSurvole(null)
  }

  /** Ligne de l'arbre désignée par la souris. Un point passe avant un trait, et le plus récent l'emporte. */
  function ligneSous(p: Point, v: Vue): number | null {
    let meilleure: { numero: number; ecart: number } | null = null
    const point = [...places].reverse().find((l) => distance(l.point!, p) * v.zoom <= CONTACT)
    if (point) return point.numero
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
        ...(outil === 'selection'
          ? []
          : [{ nom: 'Lâcher l’outil', touche: 'Échap', faire: () => changerOutil('selection') }]),
        { nom: 'Tout voir', touche: 'F', faire: () => setVue(null) },
        ...(arbre.reprise < arbre.lignes.length
          ? [{ nom: 'Reprendre à la fin', faire: () => enregistrer(reprendre(arbre, arbre.lignes.length)) }]
          : []),
      ]
    }
    return [
      ...(coteDe(ligne)
        ? [
            { nom: 'Changer la cote', faire: () => ouvrirCote(ligne.numero) },
            ...(ligne.cotee
              ? [
                  {
                    nom: 'Retirer la cote de la feuille',
                    faire: () => enregistrer(modifierLigne(arbre, ligne.numero, { cotee: false })),
                  },
                ]
              : []),
            {
              nom: 'Lier la cote à un autre trait',
              faire: () => {
                changerOutil('lier')
                setPremier(ligne.numero)
              },
            },
            ...(ligne.lien !== undefined
              ? [{ nom: 'Délier', faire: () => enregistrer(delier(arbre, ligne.numero)) }]
              : []),
          ]
        : []),
      ...(ligne.entier
        ? [{ nom: 'Rendre le trait entier', faire: () => enregistrer(rendreEntier(arbre, ligne.numero)) }]
        : []),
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
    setSaisie(null)
  }

  function changerOutil(nouveau: Outil) {
    abandonner()
    setOutil(nouveau)
    setBase(null)
    setMesuree(null)
    setAngleMesure(null)
    setPremier(null)
    setEditee(null)
  }

  // --- Cotes et liens (décisions D122 et D123) -------------------------------------------

  const ligneNumero = (numero: number | null) => arbre.lignes.find((l) => l.numero === numero)
  function changerCote(numero: number, mm: number) {
    // Les traits se déplacent : un tracé commencé, une référence d'équerre ou une mesure seraient périmés.
    setTrace(null)
    setBase(null)
    setMesuree(null)
    setAngleMesure(null)
    enregistrer(coter(arbre, numero, mm, fixes))
  }

  /** Montre la cote d'un trait de l'élève et ouvre sa case. */
  function ouvrirCote(numero: number) {
    const l = ligneNumero(numero)
    if (!l || !coteDe(l)) return
    if (!l.cotee) enregistrer(modifierLigne(arbre, numero, { cotee: true }))
    setEditee(numero)
  }

  function donneeSous(p: Point, v: Vue): DonneeCotee | null {
    const [proche] = cotables
      .map((d) => ({ d, ecart: ecartTrait(p, d.trait) * v.zoom }))
      .filter((x) => x.ecart <= CONTACT)
      .sort((x, y) => x.ecart - y.ecart)
    return (
      proche?.d ??
      cotables.find((d) => d.trait.type === 'arc' && distance(d.trait.centre, p) * v.zoom <= CONTACT) ??
      null
    )
  }

  /** Un clic avec l'outil « Coter » : sur un trait de l'élève, la case s'ouvre ; sur une donnée, la cote s'affiche. */
  function coterSous(p: Point, v: Vue) {
    const numero = ligneSous(p, v)
    const l = ligneNumero(numero)
    if (l && coteDe(l)) return ouvrirCote(l.numero)
    const d = donneeSous(p, v)
    if (!d) return
    const deja = arbre.cotesChangees ?? []
    enregistrer({
      ...arbre,
      cotesChangees: deja.includes(d.rang) ? deja.filter((r) => r !== d.rang) : [...deja, d.rang],
    })
  }

  function lierSous(p: Point, v: Vue) {
    const l = ligneNumero(ligneSous(p, v))
    if (!l || !coteDe(l)) return
    if (premier === null || !ligneNumero(premier)) setPremier(l.numero)
    else enregistrer(lier(arbre, premier, l.numero, fixes))
  }

  /** Pendant un calcul, cliquer un trait écrit le nom de sa cote. */
  function nomSous(p: Point, v: Vue): string | null {
    const l = ligneNumero(ligneSous(p, v))
    if (l && coteDe(l)) return nomCote(l)
    return donneeSous(p, v)?.nom ?? null
  }
  const attendCote = outilsPieces && peutTaper && !!trace.frappe && /[=+\-−*×/÷(]$/.test(trace.frappe)

  // --- Tracé --------------------------------------------------------------------------

  /** En géométrie de base, le cadenas ne garde qu'un rayon (D13). Une cote tapée reste possible (D121). */
  const longueurDroite = outilsPieces ? imposee : tapee

  function viserAvecOutil(p: Point, v: Vue, angle: number): Visee & { vise?: Point } {
    const rayon = ACCROCHAGE / v.zoom
    const [a, debut] = trace?.points ?? []
    const imposer = (vise: Visee, l: number | null): Visee & { vise?: Point } =>
      l === null || !a
        ? vise
        : distance(a, vise.point) > EPSILON
          ? { ...vise, point: aLongueur(a, vise.point, l), vise: vise.point }
          : // Cote validée sans bouger la souris : le trait part vers la droite.
            tapee === null
            ? vise
            : { ...vise, point: { x: a.x + l, y: a.y } }

    if (a && ALIGNES.includes(outil)) {
      return imposer(
        viserDepuis(a, p, trace!.survoles, points, tous, rayon),
        outil === 'segment' ? longueurDroite : null,
      )
    }
    if (a && outil === 'perpendiculaire' && base) {
      return imposer(viserPerpendiculaire(a, base, p, points, tous, rayon), longueurDroite)
    }
    if (a && debut && outil === 'arc') {
      const r = distance(a, debut)
      const t = angleDepuis(a, debut) + angle
      return { point: { x: a.x + r * Math.cos(t), y: a.y + r * Math.sin(t) }, sorte: 'libre' }
    }
    const vise = viser(p, points, tous, rayon)
    return outil === 'arc' ? imposer(vise, imposee) : outil === 'cercle' ? imposer(vise, tapee) : vise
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
    if (tapee === null && distance(a, p) * v.zoom <= SEUIL_MOUVEMENT) return null
    if (outil === 'cercle') return [cercle(a, tapee ?? distance(a, p), crayon)]
    if (outil === 'droite') return [droiteEntiere(a, p, crayon, donnees.largeur, donnees.hauteur)]
    if (outil === 'segment' || outil === 'perpendiculaire') return traitFini(a, p, crayon, longueurDroite !== null)
    return null
  }

  /** Ouverture prise entre deux points et imposée au tracé en cours. */
  const reporte = impose && tapee === null ? longueur.ecart : undefined

  // --- Appuis notés au moment du tracé, pour que le trait suive si une cote change (décision D128)

  const appuyerEn = (p: Point) => appuyer(arbre, p, fixes, donnes)

  function suiviDe({ point, repere, vise = point }: Visee & { vise?: Point }, t: Trait): Suivi | undefined {
    const [a, debut] = trace?.points ?? []
    const ecart = trace?.ecart ?? reporte
    const libre = (pos: Point): Appui => ({ ancre: { sorte: 'fixe', libre: true }, pos })
    if (t.type === 'arc') {
      // Un cercle posé d'un clic, avec un rayon imposé, n'a que son centre.
      if (!a) return { type: 'rond', centre: appuyerEn(t.centre), ecart }
      const par =
        outil === 'arc' ? (trace!.impose ? null : appuyerEn(debut!)) : tapee === null ? appuyerEn(point) : null
      const fins = outil === 'arc' && t.etendue < TOUR ? [appuyerEn(bouts(t)[0]), appuyerEn(bouts(t)[1])] : []
      return {
        type: 'rond',
        centre: appuyerEn(a),
        ecart: outil === 'arc' ? trace!.ecart : undefined,
        par: par && !estLibre(par) ? par : undefined,
        bouts: fins.filter((b) => !estLibre(b)),
      }
    }
    if (!a) return undefined
    if (outil === 'perpendiculaire' && base) {
      return {
        type: 'droit',
        de: appuyerEn(a),
        vers: appuyerEquerre(arbre, a, point, base, fixes),
        longueur: longueurDroite !== null,
        ecart: longueurDroite !== null ? ecart : undefined,
      }
    }
    // Aligné sur un point survolé : c'est ce point qui donne la direction, pas la fin du trait.
    const cible = repere ?? vise
    return {
      type: 'droit',
      de: appuyerEn(a),
      vers: distance(a, cible) > EPSILON ? appuyerEn(cible) : libre(point),
      longueur: outil === 'segment' && longueurDroite !== null,
      ecart: outil === 'segment' && longueurDroite !== null ? ecart : undefined,
      cadre: outil === 'droite' ? [donnees.largeur, donnees.hauteur] : undefined,
    }
  }

  function finirCourbe(passe: readonly Point[]) {
    enregistrer(
      ajouterLigne(arbre, [courbe(passe, crayon)], 'courbe', { type: 'points', points: passe.map(appuyerEn) }),
    )
    setTrace(null)
  }

  /** Un clic : pose un point du tracé, ou le termine. Renvoie vrai si quelque chose est terminé. */
  function placer(libre: Point, v: Vue): boolean {
    if (outil === 'perpendiculaire' && !base) {
      const t = segmentSous(libre, tous, v)
      if (t) setBase(t)
      return true
    }
    const angle = angleVers(libre, v)
    const visee = viserAvecOutil(libre, v, angle)
    const { point } = visee
    if (outil === 'point') {
      const avec = ajouterPoint(arbre, point, appuyerEn(point))
      if (avec !== arbre) enregistrer(avec)
      return true
    }
    if (outil === 'courbe' && trace) {
      const pres = (q: Point) => distance(q, point) * v.zoom <= SEUIL_MOUVEMENT
      const suite = trace.points
      if (pres(suite.at(-1)!)) {
        if (suite.length < 3) return false
        finirCourbe(suite)
      } else if (suite.length >= 3 && pres(suite[0]!)) finirCourbe([...suite, suite[0]!])
      else {
        setTrace({ points: [...suite, point], survoles: [] })
        return false
      }
      return true
    }
    const traces = resultat(point, v, angle)
    if (traces) {
      if (traces.some((t) => !estDejaTrace(traits, t))) {
        enregistrer(ajouterLigne(arbre, traces, GENRES[outil], suiviDe(visee, traces[0]!)))
      }
      const premier = traces[0]!
      // Le dernier rayon reste disponible, comme un compas gardé ouvert (décision D11). Il ne remplace
      // jamais un résultat de calcul validé (décision D61).
      if (premier.type === 'arc' && !impose && (!longueurProposee || longueur.mm === null)) retenir(premier.rayon)
      setTrace(null)
      return true
    }
    const [a, cote] = trace?.points ?? []
    if (a && tapee === null && distance(a, point) * v.zoom <= SEUIL_MOUVEMENT) return false
    if (a && cote && outil === 'angle') {
      setAngleMesure([a, cote, point])
      setTrace(null)
      return true
    }
    if (a && outil === 'mesurer') {
      setMesuree({ a, b: point })
      retenir(distance(a, point), [appuyerEn(a), appuyerEn(point)])
      setTrace(null)
      return true
    }
    if (trace && trace.points.length >= 2) return false
    setMesuree(null)
    setAngleMesure(null)
    setParcouru(0)
    setTrace({
      points: [...(trace?.points ?? []), point],
      survoles: [],
      impose: !!a && imposee !== null,
      ecart: a && reporte,
    })
    return false
  }

  const retenir = (mm: number, ecart?: Ecart) => setLongueur({ texte: arrondi(mm), mm, ecart })

  function commencer(e: PointerEvent<SVGSVGElement>) {
    if (!vue || glisse.current) return
    const ecran = positionEcran(e.currentTarget, e)
    const libre = versFeuille(vue, ecran)
    if (e.button === 1 || (e.button === 0 && outil === 'main')) {
      e.preventDefault()
      glisse.current = { ecran, vue }
    } else if (e.button !== 0) {
      return
    } else if (outil === 'selection') {
      return setChoisi(ligneSous(libre, vue))
    } else if (outil === 'ajuster') {
      const coupe = ajusterArbre(arbre, libre, fixes, CONTACT / vue.zoom)
      if (coupe) enregistrer(coupe.arbre)
      return
    } else if (outil === 'reduire') {
      return enregistrer(reduire(arbre, libre, fixes, ACCROCHAGE / vue.zoom))
    } else if (outil === 'coter') {
      // Sans quoi le clic retirerait aussitôt le curseur de la case.
      e.preventDefault()
      return coterSous(libre, vue)
    } else if (outil === 'lier') {
      return lierSous(libre, vue)
    } else if (attendCote) {
      const nom = nomSous(libre, vue)
      if (nom) setTrace({ ...trace, frappe: trace.frappe + nom })
      return
    } else if (outil === 'effacer') {
      const numero = ligneSous(libre, vue)
      if (numero !== null) supprimer(numero)
      return
    } else if (outil === 'prolonger') {
      if (!saisie) setSaisie(saisirBout(arbre, libre, CONTACT / vue.zoom))
      else etirer(saisie, libre, vue)
      appui.current = { ecran, bouge: false, fini: saisie !== null }
    } else {
      appui.current = { ecran, bouge: false, fini: placer(libre, vue) }
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    setSouris(libre)
  }

  function etirer(poignee: Poignee, libre: Point, v: Vue) {
    const suite = prolongerArbre(arbre, poignee, libre, fixes, ACCROCHAGE / v.zoom)
    if (!suite) return
    enregistrer(suite.arbre)
    setSaisie(null)
  }

  function bouger(e: PointerEvent<SVGSVGElement>) {
    if (!vue) return
    const ecran = positionEcran(e.currentTarget, e)
    const libre = versFeuille(vue, ecran)
    const g = glisse.current
    if (g) {
      return setVue({ zoom: g.vue.zoom, dx: g.vue.dx + ecran.x - g.ecran.x, dy: g.vue.dy + ecran.y - g.ecran.y })
    }
    setSouris(libre)
    if (appui.current && distance(ecran, appui.current.ecran) > SEUIL_MOUVEMENT) appui.current.bouge = true
    if (!trace) return
    setParcouru(angleVers(libre, vue))
    const touche = ALIGNES.includes(outil) ? viser(libre, points, [], ACCROCHAGE / vue.zoom) : null
    if (touche?.sorte === 'point' && !trace.survoles.includes(touche.point)) {
      setTrace({ ...trace, survoles: [...trace.survoles, touche.point] })
    }
  }

  /** Relâcher après avoir glissé vaut un clic : on trace aussi en maintenant le bouton (D89). */
  function terminer(e: PointerEvent<SVGSVGElement>) {
    const a = appui.current
    glisse.current = null
    appui.current = null
    if (!vue || !a?.bouge || a.fini) return
    const libre = versFeuille(vue, positionEcran(e.currentTarget, e))
    if (saisie) etirer(saisie, libre, vue)
    else if (trace) placer(libre, vue)
  }

  // --- Affichage ----------------------------------------------------------------------

  const deTrace = DE_TRACE.includes(outil)
  const choixBase = outil === 'perpendiculaire' && !base
  const curseur = souris ?? (tapee === null ? null : trace!.points[0]!)
  const visee = vue && curseur && deTrace && !choixBase ? viserAvecOutil(curseur, vue, parcouru) : null
  const enCourbe = outil === 'courbe' ? (trace?.points ?? []) : []
  const apercu =
    visee && enCourbe.length > 0
      ? apercuCourbe([...enCourbe, visee.point], crayon)
      : visee && vue
        ? resultat(visee.point, vue, parcouru)
        : null
  const baseVisee = vue && souris && choixBase ? segmentSous(souris, tous, vue) : base
  const coupe = vue && souris && outil === 'ajuster' ? ajusterArbre(arbre, souris, fixes, CONTACT / vue.zoom) : null
  const reduction =
    vue && souris && outil === 'reduire' ? viserReduction(arbre, souris, fixes, ACCROCHAGE / vue.zoom) : null
  const vise = vue && souris && (outil === 'lier' || outil === 'coter') ? ligneSous(souris, vue) : null
  const donneeVisee =
    vue && souris && (outil === 'coter' || attendCote) && !ligneNumero(ligneSous(souris, vue))
      ? donneeSous(souris, vue)
      : null
  const lienChoisi = ligneNumero(premier ?? choisi)?.lien
  /** Lignes mises en évidence : la ligne choisie, survolée ou visée, et celles qui partagent sa cote. */
  const enVue = (l: { numero: number; lien?: number }) =>
    [choisi, survole, premier, vise].includes(l.numero) || (lienChoisi !== undefined && l.lien === lienChoisi)
  /** Rayons donnés, écrits d'office dans les exercices où l'on mesure (décision D125). */
  const donneesCotees = cotables.filter(
    (d) => (!donnees.cotes?.length && d.trait.type === 'arc') !== (arbre.cotesChangees ?? []).includes(d.rang),
  )
  const ligneEditee = ligneNumero(editee)
  const porteurEdite = ligneEditee && porteur(ligneEditee)
  const aEffacer = vue && souris && outil === 'effacer' ? ligneSous(souris, vue) : null
  const poignee =
    vue && souris && outil === 'prolonger' ? (saisie ?? saisirBout(arbre, souris, CONTACT / vue.zoom)) : null
  const etire =
    saisie && vue && souris ? prolongerArbre(arbre, saisie, souris, fixes, ACCROCHAGE / vue.zoom)?.trait : null
  const saisi = poignee && (etire ?? arbre.lignes.find((l) => l.numero === poignee.numero)?.morceaux[poignee.morceau])
  const boutSaisi = poignee && saisi && bouts(saisi)[poignee.bout === 'debut' ? 0 : 1]
  const [depart, debutArc] = trace?.points ?? []
  const angle =
    angleMesure ??
    (outil === 'angle' && depart && debutArc && visee ? ([depart, debutArc, visee.point] as const) : null)
  const e = (p: Point) => versEcran(vue!, p)

  // Mesure en direct (décision D63), réservée aux pièces : la géométrie de base se fait sans mesurer.
  let mesure: { nom: string; symbole: string; valeur: number; unite?: string } | null = null
  if (angle) mesure = { nom: 'Angle', symbole: '∠', valeur: ecartAngle(...angle), unite: '°' }
  else if (visee && (outil === 'cercle' || outil === 'arc')) {
    const r = debutArc && depart ? distance(depart, debutArc) : (imposee ?? (depart && distance(depart, visee.point)))
    if (r)
      mesure = diametre ? { nom: 'Diamètre', symbole: 'Ø', valeur: 2 * r } : { nom: 'Rayon', symbole: 'R', valeur: r }
  } else if (visee && depart && outil !== 'droite' && outil !== 'angle' && outil !== 'courbe') {
    mesure = { nom: outil === 'mesurer' ? 'Écart' : 'Longueur', symbole: 'L', valeur: distance(depart, visee.point) }
  } else if (mesuree) {
    mesure = { nom: 'Écart', symbole: 'L', valeur: distance(mesuree.a, mesuree.b) }
  }
  const calcul = trace?.frappe && !/^[\d,]+$/.test(trace.frappe)
  const bulle = trace?.frappe
    ? [
        `${rond ? (diametre ? 'Ø' : 'R') : 'L'} ${trace.frappe}▏${calcul ? '' : 'mm'}`,
        attendCote ? 'cliquez un trait coté' : lue === null ? '' : calcul ? `= ${arrondi(lue)} mm` : 'Entrée ou clic',
      ]
    : [
        visee &&
          NOMS_VISEE[outil === 'perpendiculaire' && depart && visee.sorte === 'aligne' ? 'equerre' : visee.sorte],
        outilsPieces && visee && mesure && `${mesure.symbole} ${arrondi(mesure.valeur)}${mesure.unite ?? ''}`,
        visee &&
          imposee !== null &&
          mesure &&
          (outil === 'cercle' ||
            outil === 'arc' ||
            (longueurDroite !== null && (outil === 'segment' || outil === 'perpendiculaire'))) &&
          (outilsPieces ? 'imposé' : 'rayon gardé'),
        peutTaper && imposee === null && 'tapez la cote',
      ]

  const actif = [...outils, DEPLACER].find((o) => o.outil === outil)!
  const clics = trace?.points.length ?? 0
  const { etapes, rang } = etapesDe(outil, {
    clics,
    base: base !== null,
    imposee: imposee !== null && (outil !== 'cercle' || clics === 0),
    saisie: saisie !== null || premier !== null,
  })
  const bouton = (o: FicheOutil) => (
    <BoutonIcone
      key={o.nom}
      icone={o.outil}
      nom={o.nom}
      court={o.court}
      aide={o.aide}
      touche={o.touche}
      actif={outil === o.outil}
      onClick={() => changerOutil(o.outil)}
    />
  )

  return (
    <div className="atelier">
      <div className="outils" role="toolbar" aria-label="Outils">
        {entete && <div className="lot entete">{entete}</div>}
        {!verrouillee && (
          <>
            {['Choisir', 'Tracer'].map((lot) => (
              <Lot key={lot} nom={lot}>
                {outils.filter((o) => o.lot === lot).map(bouton)}
              </Lot>
            ))}
            <Lot nom="Type de trait">
              <BoutonIcone
                icone="fin"
                nom="Trait fin"
                aide="Le trait de base."
                actif={crayon === 'fin'}
                onClick={() => setCrayon('fin')}
              />
              <BoutonIcone
                icone="fort"
                nom="Trait fort"
                aide="Facultatif : pour faire ressortir un trait."
                actif={crayon === 'fort'}
                onClick={() => setCrayon('fort')}
              />
              <BoutonIcone
                icone="axe"
                nom="Trait d’axe"
                aide="Trait mixte, pour les axes de symétrie."
                actif={crayon === 'axe'}
                onClick={() => setCrayon('axe')}
              />
            </Lot>
            <Lot nom="Modifier">{outils.filter((o) => o.lot === 'Modifier').map(bouton)}</Lot>
            <Lot nom="Coter">{outils.filter((o) => o.lot === 'Coter').map(bouton)}</Lot>
            <Lot nom={outilsPieces ? 'Mesurer et reporter' : 'Écartement'}>
              {outils.filter((o) => o.outil === 'mesurer' || o.outil === 'angle').map(bouton)}
              {outilsPieces && (
                <label className="case-longueur">
                  <input
                    ref={champLongueur}
                    className="longueur"
                    aria-label="Longueur (mm)"
                    title="Longueur ou rayon à reporter (L) : un nombre ou un calcul, comme 75 − 32. Entrée pour l’imposer."
                    placeholder="ou calcul"
                    value={longueur.texte}
                    onChange={(ev) => setLongueur({ texte: ev.target.value, mm: lireCote(ev.target.value, valeurs) })}
                    onKeyDown={(ev) => {
                      if (ev.key !== 'Enter' || longueur.mm === null) return
                      setImpose(true)
                      ev.currentTarget.blur()
                    }}
                  />
                  <span>
                    {longueur.mm !== null && /[^\d\s.,]/.test(longueur.texte)
                      ? `= ${arrondi(longueur.mm)} mm`
                      : 'Longueur (mm)'}
                  </span>
                </label>
              )}
              <BoutonIcone
                icone="imposer"
                nom={outilsPieces ? 'Imposer cette longueur' : 'Garder ce rayon'}
                court={outilsPieces ? 'Imposer' : 'Garder'}
                aide={
                  outilsPieces
                    ? 'Le prochain trait ou rayon aura exactement cette longueur.'
                    : 'Les prochains cercles et arcs gardent ce rayon, comme un compas resté ouvert.'
                }
                touche="I"
                disabled={longueur.mm === null}
                actif={imposee !== null}
                onClick={() => setImpose(imposee === null)}
              />
            </Lot>
            <Lot nom="Historique">
              <BoutonIcone
                icone="annuler"
                nom="Annuler"
                touche="Ctrl + Z"
                disabled={!dessin.peutAnnuler && !trace && !saisie}
                onClick={() => revenir(annuler)}
              />
              <BoutonIcone
                icone="retablir"
                nom="Rétablir"
                touche="Ctrl + Y"
                disabled={!dessin.peutRetablir}
                onClick={() => revenir(retablir)}
              />
            </Lot>
          </>
        )}
        {verifier && (
          <Lot nom="Exercice">
            <BoutonIcone
              icone="verifier"
              nom="Vérifier le tracé"
              court="Vérifier"
              touche="Entrée"
              onClick={controler}
            />
          </Lot>
        )}
      </div>

      <div className="plan">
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
            if (trace || saisie || glisse.current) return abandonner()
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
                  {donnees.cotes?.map((c) => (
                    <Cotation key={c.texte} cote={c} zoom={vue.zoom} />
                  ))}
                </g>
                <g className="correction" data-testid="correction">
                  {correction.map((t, i) => (
                    <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                  ))}
                </g>
                <g data-testid="traits">
                  {traits.map((t, i) => (
                    <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                  ))}
                </g>
                <g className="reussite-trace" data-testid="reussite">
                  {reussite.map((t, i) => (
                    <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                  ))}
                </g>
                {outil === 'reduire' && (
                  <g className="fantome" data-testid="fantome">
                    {lignesVisibles(arbre).map(
                      (l) => l.entier && <TraitCrayon key={l.numero} trait={l.entier} zoom={vue.zoom} />,
                    )}
                  </g>
                )}
                <g className="perdus" data-testid="perdus">
                  {lignesVisibles(arbre)
                    .filter((l) => l.perdu)
                    .flatMap((l) => l.morceaux)
                    .map((t, i) => (
                      <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                    ))}
                </g>
                <g className="selection" data-testid="selection">
                  {lignesVisibles(arbre)
                    .filter(enVue)
                    .flatMap((l) => l.morceaux)
                    .concat(donneeVisee ? [donneeVisee.trait] : [])
                    .map((t, i) => (
                      <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                    ))}
                </g>
                <g data-testid="apercu">
                  {apercu?.map((t, i) => (
                    <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                  ))}
                  {etire && <TraitCrayon trait={etire} zoom={vue.zoom} />}
                </g>
                <g className="a-retirer" data-testid="a-retirer">
                  {(coupe ? [coupe.retire] : (arbre.lignes.find((l) => l.numero === aEffacer)?.morceaux ?? [])).map(
                    (t, i) => (
                      <TraitCrayon key={i} trait={t} zoom={vue.zoom} />
                    ),
                  )}
                </g>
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
              <g transform={`translate(${vue.dx} ${vue.dy})`} data-testid="cotes">
                {donneesCotees.map((d) => (
                  <CoteDuTrait
                    key={d.rang}
                    trait={d.trait}
                    texte={ecrireCote(d.nom, d.cote)}
                    zoom={vue.zoom}
                    rang={d.rang}
                  />
                ))}
                {lignesVisibles(arbre).map((l) => {
                  const [t, cote] = [porteur(l), coteDe(l)]
                  if (!l.cotee || !t || !cote || l.numero === editee) return null
                  return (
                    <g
                      key={l.numero}
                      className="cote-eleve"
                      data-cote={l.numero}
                      onPointerDown={(ev) => {
                        if (verrouillee || ev.button !== 0 || (outil !== 'selection' && outil !== 'coter')) return
                        ev.stopPropagation()
                        ev.preventDefault()
                        ouvrirCote(l.numero)
                      }}
                    >
                      <CoteDuTrait
                        trait={t}
                        texte={ecrireCote(outilsPieces ? nomCote(l) : undefined, cote)}
                        zoom={vue.zoom}
                        rang={l.numero}
                      />
                    </g>
                  )
                })}
              </g>
              {milieux.map((c, i) => (
                <path
                  key={i}
                  className="centre"
                  data-testid="centre"
                  transform={`translate(${e(c).x} ${e(c).y})`}
                  d="M-6 0H-2M2 0H6M0 -6V-2M0 2V6M-.5 0H.5"
                />
              ))}
              {places.map((l) => (
                <g
                  key={l.numero}
                  className={[
                    'point-place',
                    l.numero === aEffacer && 'point-efface',
                    (l.numero === choisi || l.numero === survole) && 'point-choisi',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-testid="point-place"
                  transform={`translate(${e(l.point!).x} ${e(l.point!).y})`}
                >
                  <circle r={3.5} />
                  {l.nom && (
                    <text x={9} y={-8}>
                      {l.nom}
                    </text>
                  )}
                </g>
              ))}
              {donnees.points.map(({ nom, position }) => (
                <g key={nom} className="point" transform={`translate(${e(position).x} ${e(position).y})`}>
                  <path d="M-5 -5L5 5M-5 5L5 -5" />
                  <text x={-9} y={-10} textAnchor="end">
                    {nom}
                  </text>
                </g>
              ))}

              {etiquettes.map(({ nom, position, vers }, i) => (
                <g key={i} className="point" data-testid={`etiquette-${nom}`}>
                  <text x={e(position).x + 17 * vers.x} y={e(position).y + 17 * vers.y + 5} textAnchor="middle">
                    {nom}
                  </text>
                </g>
              ))}

              {outil === 'mesurer' && depart && visee && <GuideDroit a={e(depart)} b={e(visee.point)} court />}
              {mesuree && (
                <g transform={`translate(${vue.dx} ${vue.dy})`} data-testid="cote-mesuree">
                  <Cotation
                    cote={{
                      ...mesuree,
                      decalage: 0,
                      texte: outilsPieces ? arrondi(distance(mesuree.a, mesuree.b)) : '',
                    }}
                    zoom={vue.zoom}
                  />
                </g>
              )}
              {trace?.points.map((p, i) => (
                <Marque key={i} position={e(p)} sorte="libre" />
              ))}
              {outil === 'angle' && depart && !debutArc && visee && (
                <GuideDroit a={e(depart)} b={e(visee.point)} court />
              )}
              {angle && <GuideAngle sommet={e(angle[0])} a={e(angle[1])} b={e(angle[2])} />}
              {boutSaisi && <Marque position={e(boutSaisi)} sorte="point" />}
              {reduction && <Marque position={e(reduction.point)} sorte={reduction.croisement ? 'point' : 'trait'} />}
              {visee && <Marque position={e(visee.point)} sorte={visee.sorte} />}
              {visee && bulle.some(Boolean) && (
                <Bulle
                  position={e(visee.point)}
                  texte={bulle.filter(Boolean).join('  ·  ')}
                  largeur={taille.largeur}
                  saisie={!!trace?.frappe}
                />
              )}
            </>
          )}
        </svg>
        {vue && ligneEditee && porteurEdite && coteDe(ligneEditee) && (
          <div
            className="case-cote"
            style={{
              left: e(ancre(porteurEdite, vue.zoom, ligneEditee.numero)).x,
              top: e(ancre(porteurEdite, vue.zoom, ligneEditee.numero)).y,
            }}
          >
            <ChampCote
              key={ligneEditee.numero}
              nom="Nouvelle cote"
              mm={coteDe(ligneEditee)!.mm}
              valeurs={valeurs}
              valider={(mm) => {
                setEditee(null)
                if (mm !== null) changerCote(ligneEditee.numero, mm)
              }}
            />
          </div>
        )}
        <div
          className="vue-outils"
          role="group"
          aria-label="Vue"
          style={{ right: children && panneauOuvert ? VOLETS.panneau + 8 : 8 }}
        >
          {!verrouillee && (
            <BoutonIcone
              icone="main"
              nom="Déplacer"
              touche="molette enfoncée"
              actif={outil === 'main'}
              onClick={() => changerOutil('main')}
            />
          )}
          <BoutonIcone
            icone="moins"
            nom="Zoom arrière"
            onClick={() => changerVue.current((v) => zoomer(v, milieu(taille), 1 / 1.4))}
          />
          <BoutonIcone
            icone="plus"
            nom="Zoom avant"
            onClick={() => changerVue.current((v) => zoomer(v, milieu(taille), 1.4))}
          />
          <BoutonIcone icone="tout" nom="Tout voir" touche="F" onClick={() => setVue(null)} />
          <BoutonIcone icone="plein" nom="Plein écran" aide="Échap pour en sortir." onClick={pleinEcran} />
        </div>
        {arbreOuvert ? (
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
            nomsCotes={outilsPieces}
            valeurs={valeurs}
            coter={changerCote}
            delier={(numero) => enregistrer(delier(arbre, numero))}
            verrouille={verrouillee}
            replier={() => setArbreOuvert(false)}
          />
        ) : (
          <button type="button" className="ouvrir-arbre" onClick={() => setArbreOuvert(true)}>
            <Icone nom="arbre" /> Arbre
            {arbre.lignes.length > 0 && ` (${arbre.lignes.length})`}
          </button>
        )}
        {children && panneauOuvert && (
          <aside className="panneau">
            <button
              type="button"
              className="replier"
              aria-label="Replier la consigne"
              title="Replier la consigne"
              onClick={() => setPanneauOuvert(false)}
            >
              <Icone nom="replier" />
            </button>
            {children}
          </aside>
        )}
        {children && !panneauOuvert && (
          <button type="button" className="ouvrir-panneau" onClick={() => setPanneauOuvert(true)}>
            <Icone nom="enonce" /> Consigne
          </button>
        )}
      </div>

      <div className="outil-actif">
        <Icone nom={outil} />
        <strong>{actif.nom}</strong>
        {etapes.length > 0 && (
          <ol aria-label="Clics à faire">
            {etapes.map((etape, i) => (
              <li
                key={etape}
                aria-current={i === rang ? 'step' : undefined}
                className={i < rang ? 'passee' : undefined}
              >
                {etape}
              </li>
            ))}
          </ol>
        )}
        <p className="consigne" role="status">
          {trace?.frappe
            ? attendCote
              ? 'Tapez un nombre ou un nom de cote, ou cliquez un trait coté pour prendre sa cote.'
              : 'Entrée ou clic pour valider la cote. Échap pour l’effacer.'
            : consigne(outil, clics, {
                base: base !== null,
                imposee: imposee !== null,
                mesuree: mesuree !== null || angleMesure !== null,
                saisie: saisie !== null || premier !== null,
                outilsPieces,
              })}
        </p>
        {outilsPieces && !verrouillee && (
          <p className="mesure" data-testid="mesure">
            {mesure ? (
              <>
                {mesure.nom} : <strong>{`${arrondi(mesure.valeur)}\u00a0${mesure.unite ?? 'mm'}`}</strong>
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

/** Toute la feuille, dans la place laissée libre par les volets ouverts. */
function entreVolets(
  donnees: Donnees,
  taille: { largeur: number; hauteur: number },
  arbre: boolean,
  panneau: boolean,
): Vue {
  const [gauche, droite] = [arbre ? VOLETS.arbre : 0, panneau ? VOLETS.panneau : 0]
  // Sur un écran étroit, les volets passent sous le dessin : voir style.css.
  if (taille.largeur - gauche - droite < 400) return toutVoir(donnees, taille, 10)
  const v = toutVoir(donnees, { ...taille, largeur: taille.largeur - gauche - droite }, 10)
  return { ...v, dx: v.dx + gauche }
}

function pleinEcran() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.()
}

/** Chiffre ou virgule tapés. Le rang du haut compte aussi sans Maj, comme sur un clavier français. */
function chiffreDe(e: KeyboardEvent): string | null {
  if (/^\d$/.test(e.key)) return e.key
  if (e.key === ',' || e.key === '.' || e.key === 'Decimal') return ','
  return /^Digit\d$/.test(e.code) ? e.code.slice(5) : null
}

/**
 * Signe à ajouter à la cote tapée. Un calcul commence par « = », ou suit un premier nombre. Sur un clavier
 * français sans Maj, « - » et les parenthèses partagent les touches 6, 5 et ° : elles donnent un chiffre,
 * sauf dans un calcul ou après des chiffres tapés avec Maj.
 */
function signeDe(e: KeyboardEvent, frappe: string, litteral: boolean, noms: boolean): string | null {
  const calcul = frappe.startsWith('=')
  if (e.key === '=' && !frappe) return '='
  if (/^[-(]$/.test(e.key) && (calcul || litteral || !/^Digit/.test(e.code)) && (frappe || e.key === '(')) return e.key
  const chiffre = chiffreDe(e)
  if (chiffre) return chiffre
  if (frappe && /^[+*/)π×÷]$/.test(e.key)) return e.key
  // Un nom de cote ne suit qu'un signe ou un autre nom : après un nombre, une lettre change d'outil.
  if (noms && frappe && /^[a-z]$/i.test(e.key) && /[=+\-*/×÷(a-z]$/i.test(frappe)) return e.key
  return null
}

/** Groupe d'icônes. */
function Lot({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div className="lot" role="group" aria-label={nom}>
      {children}
    </div>
  )
}

/** Toujours un chiffre après la virgule, pour que l'affichage ne saute pas. */
const arrondi = (mm: number) =>
  mm.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })

const ecrireCote = (nom: string | undefined, { sorte, mm }: { sorte: string; mm: number }) =>
  `${nom ? `${nom} =` : sorte} ${mm.toLocaleString('fr-FR', { maximumFractionDigits: 1, useGrouping: false })}`

/** Côté où s'écrit un rayon : au milieu de l'arc, sinon dans une direction propre à chaque cercle. */
const angleCote = (t: Extract<Trait, { type: 'arc' }>, rang: number) =>
  t.etendue < 6 ? t.debut + t.etendue / 2 : 2.2 - 0.45 * (rang % 5)

function CoteDuTrait({ trait: t, texte, zoom, rang }: { trait: Trait; texte: string; zoom: number; rang: number }) {
  if (t.type === 'arc') {
    return <CoteRayon centre={t.centre} rayon={t.rayon} angle={angleCote(t, rang)} texte={texte} zoom={zoom} />
  }
  if (t.type !== 'segment') return null
  const [a, b] = t.a.x < t.b.x || (t.a.x === t.b.x && t.a.y > t.b.y) ? [t.a, t.b] : [t.b, t.a]
  return <Cotation cote={{ a, b, decalage: 20 / zoom, texte }} zoom={zoom} />
}

/** Endroit où s'ouvre la case d'une cote. */
function ancre(t: Trait, zoom: number, rang: number): Point {
  if (t.type === 'arc') {
    const [k, a] = [t.rayon * zoom < 80 ? t.rayon + 32 / zoom : t.rayon * 0.55, angleCote(t, rang)]
    return { x: t.centre.x + k * Math.cos(a), y: t.centre.y + k * Math.sin(a) }
  }
  return t.type === 'segment' ? { x: (t.a.x + t.b.x) / 2, y: (t.a.y + t.b.y) / 2 } : t.points[0]!
}

/** Raison de l'accrochage, écrite près du curseur (décision D96). */
const NOMS_VISEE = { point: 'Point', aligne: 'Aligné', trait: 'Sur le trait', equerre: 'À 90°', libre: '' }

/** Courbe en cours. Un point déjà posé, survolé de nouveau, n'en ajoute pas un second. */
function apercuCourbe(passe: readonly Point[], crayon: Crayon): Trait[] {
  const p = passe.filter((q, i) => i === 0 || distance(q, passe[i - 1]!) > EPSILON)
  return p.length >= 3 ? [courbe(p, crayon)] : p.length === 2 ? [segment(p[0]!, p[1]!, crayon)] : []
}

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

/** Clics attendus par l'outil, et rang du prochain (décision D108). */
function etapesDe(
  outil: Outil,
  { clics, base, imposee, saisie }: { clics: number; base: boolean; imposee: boolean; saisie: boolean },
): { etapes: string[]; rang: number } {
  switch (outil) {
    case 'segment':
      return { etapes: ['Départ', 'Arrivée'], rang: clics }
    case 'droite':
    case 'mesurer':
      return { etapes: ['Premier point', 'Second point'], rang: clics }
    case 'cercle':
      return { etapes: imposee ? ['Centre'] : ['Centre', 'Point du cercle'], rang: clics }
    case 'arc':
      return { etapes: ['Centre', 'Début', 'Fin'], rang: clics }
    case 'courbe':
      return {
        etapes: ['Premier point', 'Points suivants, dans l’ordre', 'Double-clic pour finir'],
        rang: Math.min(clics, 1),
      }
    case 'perpendiculaire':
      return { etapes: ['Trait de référence', 'Départ', 'Arrivée'], rang: base ? 1 + clics : 0 }
    case 'angle':
      return { etapes: ['Sommet', 'Premier côté', 'Second côté'], rang: clics }
    case 'lier':
      return { etapes: ['Trait qui garde sa cote', 'Trait à lier'], rang: saisie ? 1 : 0 }
    case 'prolonger':
      return { etapes: ['Bout du trait', 'Nouvelle fin'], rang: saisie ? 1 : 0 }
    default:
      return { etapes: [], rang: 0 }
  }
}

/** Angle ASB en degrés, de 0 à 180. */
function ecartAngle(s: Point, a: Point, b: Point): number {
  const ecart = normaliserAngle(angleDepuis(s, b) - angleDepuis(s, a))
  return (Math.min(ecart, 2 * Math.PI - ecart) * 180) / Math.PI
}

function consigne(
  outil: Outil,
  clics: number,
  etat: { saisie: boolean; base: boolean; imposee: boolean; mesuree: boolean; outilsPieces: boolean },
): string {
  const finir = 'Échap pour abandonner.'
  switch (outil) {
    case 'selection':
      return 'Cliquez un trait pour le choisir. Clic droit : cacher, renommer, supprimer ou reprendre à ce trait.'
    case 'ajuster':
      return 'Survolez un trait : la partie en rouge, entre deux croisements, disparaît au clic.'
    case 'reduire':
      return 'Cliquez un croisement : les cercles n’y gardent qu’un petit arc. Cliquez encore pour y réduire aussi les traits droits.'
    case 'coter':
      return etat.outilsPieces
        ? 'Cliquez un cercle ou un segment pour voir sa cote. Sur vos traits, tapez ensuite la nouvelle valeur.'
        : 'Cliquez l’un de vos cercles ou segments, puis tapez sa nouvelle cote.'
    case 'lier':
      return etat.saisie
        ? 'Cliquez chaque trait qui doit prendre la même cote. Échap pour finir.'
        : 'Cliquez le cercle ou le segment qui garde sa cote.'
    case 'effacer':
      return 'Cliquez un trait ou un point : il disparaît en entier. Pour n’en retirer qu’une partie, prenez Ajuster.'
    case 'prolonger':
      return etat.saisie ? `Cliquez où le trait doit s’arrêter. ${finir}` : 'Cliquez un trait près du bout à déplacer.'
    case 'point':
      return 'Cliquez pour marquer un repère. Placé à l’œil, il ne remplace pas une construction.'
    case 'main':
      return 'Maintenez le clic pour déplacer la feuille. La molette règle le zoom.'
    case 'droite':
      return clics === 0
        ? 'Cliquez un premier point de la droite.'
        : `Cliquez un second point : la droite traverse toute la feuille. ${finir}`
    case 'angle':
      if (clics === 0)
        return etat.mesuree
          ? 'Angle mesuré. Cliquez un nouveau sommet pour recommencer.'
          : 'Cliquez le sommet de l’angle.'
      return `Cliquez un point du ${clics === 1 ? 'premier' : 'second'} côté. ${finir}`
    case 'segment':
      if (clics === 0) return 'Cliquez le départ du trait.'
      if (etat.imposee && etat.outilsPieces) return `Longueur imposée : cliquez la direction. ${finir}`
      return 'Cliquez l’arrivée, ou tapez la longueur au clavier puis Entrée.'
    case 'cercle':
      if (etat.imposee) return 'Rayon imposé : cliquez le centre du cercle.'
      return clics === 0
        ? 'Cliquez le centre du cercle.'
        : `Cliquez un point du cercle, ou tapez le rayon${etat.outilsPieces ? ' ou un calcul (=)' : ''} puis Entrée. Tab : diamètre.`
    case 'arc':
      if (clics === 0) return 'Cliquez le centre de l’arc.'
      if (clics === 1)
        return etat.imposee
          ? `Cliquez le début de l’arc, le rayon est imposé. ${finir}`
          : 'Cliquez le début de l’arc, ou tapez le rayon puis Entrée. Tab : diamètre.'
      return `Tournez autour du centre, puis cliquez la fin. Un tour complet donne le cercle entier. ${finir}`
    case 'courbe':
      if (clics === 0) return 'Cliquez le premier point de la courbe.'
      return `Pour fermer la courbe, cliquez de nouveau le premier point. ${finir}`
    case 'perpendiculaire':
      if (!etat.base) return 'Cliquez le trait auquel vous voulez être perpendiculaire.'
      return clics === 0
        ? 'Cliquez le départ du trait. Échap pour changer de trait de référence.'
        : 'Cliquez l’arrivée, ou tapez la longueur puis Entrée.'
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
