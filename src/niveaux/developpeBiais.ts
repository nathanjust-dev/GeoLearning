import { ecrireNombre } from '../calcul/calcul'
import { diametreMoyen, longueurDeveloppee, type Virole } from '../calcul/virole'
import type { Donnees, Etiquette } from '../dessin/Feuille'
import { ecartTrait, petitTrait } from '../dessin/gestes'
import { intersections, toutesIntersections } from '../geometrie/intersections'
import {
  cercle,
  courbe,
  distance,
  distanceDroite,
  segment,
  type Courbe,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'
import { TOLERANCE, pointsSurLigne, verifierLongueur, type Depart } from './developpeVirole'
import { JUSTE, estArc, faux, surPoints, surTraits } from './droites'
import { vers } from './arcs'
import { PRECISION } from './mediatrice'
import type { Etape, Resultat } from './types'

/** Virole dont le haut est coupé par un plan incliné. Les hauteurs sont cotées sur l'extérieur. */
export interface Biais {
  diametreExterieur: number
  epaisseur: number
  grande: number
  petite: number
}

/** Le calcul de la longueur développée est celui de la virole droite. */
export const viroleDe = (b: Biais): Virole => ({
  diametreExterieur: b.diametreExterieur,
  epaisseur: b.epaisseur,
  hauteur: b.grande,
})

const DIVISIONS = 12
/** Les treize génératrices du développé : la première et la dernière sont les deux bords du joint. */
const COLONNES = Array.from({ length: DIVISIONS + 1 }, (_, k) => k)
/** Génératrices vues de face : au-delà de la septième, elles sont cachées derrière les autres. */
const DEVANT = COLONNES.slice(0, DIVISIONS / 2 + 1)
/** Numéro écrit sur la génératrice : la treizième est de nouveau la première. */
const numero = (k: number) => `${(k % DIVISIONS) + 1}`
/** Écart accepté sur le rayon du cercle à diviser. L'épaisseur le sépare d'au moins 1 mm des cercles donnés. */
const ECART_RAYON = 0.3

/** Cotes fixes au premier essai, puis nouvelles (décision D25). Plages à confirmer par le métier. */
export function biaisDeDepart(essai: number, hasard: () => number = Math.random): Biais {
  if (essai === 0) return { diametreExterieur: 205, epaisseur: 5, grande: 200, petite: 100 }
  const tirer = (min: number, max: number, pas: number) =>
    min + pas * Math.floor(hasard() * (Math.floor((max - min) / pas) + 1))
  const petite = tirer(60, 120, 5)
  return {
    diametreExterieur: tirer(120, 250, 5),
    epaisseur: tirer(2, 6, 1),
    petite,
    grande: petite + tirer(80, 140, 10),
  }
}

// --- Énoncé ---------------------------------------------------------------------------

export interface Vues {
  /** Centre de la vue de dessus. */
  centre: Point
  /** Rayon de la fibre neutre. */
  rayon: number
  /** Coupe sur la vue de face, de la grande à la petite hauteur. */
  coupe: Segment
  /** Tout ce que l'énoncé donne à voir : les outils s'y accrochent. */
  donnes: Trait[]
}

export interface FeuilleBiais {
  donnees: Donnees
  depart: Depart
  vues: Vues
}

/**
 * Vues cotées à l'échelle. Le développé se trace en face de la vue de face, sur la même base (décision D136).
 * La petite hauteur est à droite : ses lignes de rappel vont au développé sans traverser la vue.
 */
export function feuilleBiais(b: Biais): FeuilleBiais {
  const { diametreExterieur: d, epaisseur: e, grande, petite } = b
  const [x, y] = [75, 50]
  const cx = x + d / 2
  const bas = y + grande
  const cy = bas + 65 + d / 2
  const centre = { x: cx, y: cy }
  const a = { x: x + d + 110, y: bas }
  const coins = [
    { x, y },
    { x: x + d, y: bas - petite },
    { x: x + d, y: bas },
    { x, y: bas },
  ] as const
  const coupe = segment(coins[0], coins[1])
  const surCoupe = (vx: number) => y + ((vx - x) * (grande - petite)) / d
  const vertical = (vx: number, y1: number, y2: number) => segment({ x: vx, y: y1 }, { x: vx, y: y2 })
  const largeur = Math.ceil((a.x + longueurDeveloppee(viroleDe(b)) + 50) / 50) * 50
  const ligne = segment({ x: a.x - 15, y: a.y }, { x: largeur - 20, y: a.y })
  const traits = [
    ligne,
    coupe,
    ...[1, 2, 3].map((i) => segment(coins[i]!, coins[(i + 1) % 4]!)),
    cercle(centre, d / 2),
    cercle(centre, d / 2 - e),
  ]
  const lignes = [
    { style: 'cache' as const, trait: vertical(x + e, surCoupe(x + e), bas) },
    { style: 'cache' as const, trait: vertical(x + d - e, surCoupe(x + d - e), bas) },
    { style: 'axe' as const, trait: vertical(cx, surCoupe(cx) - 12, bas + 8) },
    { style: 'axe' as const, trait: vertical(cx, cy - d / 2 - 8, cy + d / 2 + 8) },
    { style: 'axe' as const, trait: segment({ x: x - 8, y: cy }, { x: x + d + 8, y: cy }) },
  ]
  return {
    depart: { a, ligne },
    vues: { centre, rayon: diametreMoyen(viroleDe(b)) / 2, coupe, donnes: [...traits, ...lignes.map((l) => l.trait)] },
    donnees: {
      largeur,
      hauteur: cy + d / 2 + 58,
      points: [{ nom: 'A', position: a }],
      traits,
      lignes,
      cotes: [
        { a: { x, y: cy }, b: { x: x + d, y: cy }, decalage: d / 2 + 36, texte: `Ø ${d}` },
        { a: { x, y: bas }, b: { x, y }, decalage: -30, texte: `${grande}` },
        { a: { x: x + d, y: bas }, b: { x: x + d, y: bas - petite }, decalage: 30, texte: `${petite}` },
        { a: { x: x + d - e, y: bas }, b: { x: x + d, y: bas }, decalage: 24, texte: `ép. ${e}` },
      ],
    },
  }
}

/** Point k de la division, à partir de la génératrice la plus courte. */
const division = ({ centre }: Vues, rayon: number, k: number): Point => {
  const angle = (k * 2 * Math.PI) / DIVISIONS
  return { x: centre.x + rayon * Math.cos(angle), y: centre.y + rayon * Math.sin(angle) }
}

/** Point de la coupe situé au-dessus d'une abscisse de la vue de face. */
const auDessus = ({ coupe: { a, b } }: Vues, x: number): Point => ({
  x,
  y: a.y + ((x - a.x) * (b.y - a.y)) / (b.x - a.x),
})

/** Hauteurs des treize génératrices, prises sur la fibre neutre (déduit de la décision D8, à confirmer). */
export function hauteursBiais(b: Biais): number[] {
  const { grande, petite, diametreExterieur } = b
  const amplitude = ((grande - petite) / 2) * (diametreMoyen(viroleDe(b)) / diametreExterieur)
  return COLONNES.map((k) => (grande + petite) / 2 - amplitude * Math.cos((k * 2 * Math.PI) / DIVISIONS))
}

// --- Construction de référence ----------------------------------------------------------

/** Le tracé complet, étape par étape : exemple animé, modèle et tests. `longueur` est celle que l'élève reporte. */
export function constructionBiais(
  b: Biais,
  { depart: { a }, vues }: FeuilleBiais,
  longueur = longueurDeveloppee(viroleDe(b)),
): Trait[][] {
  const { centre, rayon } = vues
  const p = (k: number) => division(vues, rayon, k)
  const pieds = COLONNES.map((k) => ({ x: a.x + (k * longueur) / DIVISIONS, y: a.y }))
  const coupes = DEVANT.map((k) => auDessus(vues, p(k).x))
  const niveau = (k: number) => coupes[Math.min(k, DIVISIONS - k)]!.y
  const dessous = { x: a.x + 100, y: a.y }
  return [
    // Rayon porté depuis les quatre croisements avec les axes, comme pour le cercle en 12.
    [cercle(centre, rayon), ...[0, 3, 6, 9].flatMap((k) => [-2, 2].map((j) => vers(p(k), p(k + j), rayon, 0.12)))],
    // La quatrième génératrice est l'axe de la vue, déjà tracé.
    DEVANT.filter((k) => k !== 3).map((k) => segment(p(k), { x: p(k).x, y: coupes[k]!.y - 8 })),
    pieds.slice(1).map((q) => petitTrait(q, a, dessous, 12, 'fin')),
    pieds.map((q) => segment(q, { x: q.x, y: coupes.at(-1)!.y - 15 })),
    DEVANT.map((k) => segment(coupes[k]!, { x: pieds[DIVISIONS - k]!.x + 10, y: coupes[k]!.y })),
    [courbe(pieds.map((q, k) => ({ x: q.x, y: niveau(k) })))],
  ]
}

/** Développé exact, pour la réussite et la correction. */
export function solutionBiais(b: Biais, { a }: Depart): Trait[] {
  const longueur = longueurDeveloppee(viroleDe(b))
  const hauts = hauteursBiais(b).map((h, k) => ({ x: a.x + (k * longueur) / DIVISIONS, y: a.y - h }))
  const fin = { x: a.x + longueur, y: a.y }
  return [segment(a, fin), segment(a, hauts[0]!), courbe(hauts), segment(fin, hauts.at(-1)!)]
}

// --- Reconnaissance du tracé ----------------------------------------------------------

const estSegment = (t: Trait): t is Segment => t.type === 'segment'
const estCourbe = (t: Trait): t is Courbe => t.type === 'courbe'
const ajouterSans = (points: Point[], p: Point) => {
  if (!points.some((q) => distance(p, q) <= PRECISION)) points.push(p)
}

/** Trait vertical assez haut pour porter une génératrice : le petit trait qui marque une division n'en est pas un. */
const estMontant = (t: Trait, b: Biais, a: Point) =>
  estSegment(t) && Math.abs(t.a.x - t.b.x) <= PRECISION && a.y - Math.min(t.a.y, t.b.y) >= b.petite / 2

/**
 * Divisions marquées sur la ligne de départ, A compris. Une perpendiculaire en marque une aussi : le petit trait
 * qui portait la division s'est fondu en elle (décision D41).
 */
const piedsMarques = (traits: readonly Trait[], depart: Depart): Point[] => [
  depart.a,
  ...pointsSurLigne(traits, depart).filter((p) => p.x > depart.a.x),
]

export interface Colonne {
  /** Points marqués à l'endroit de cette division, à la tolérance près. */
  pieds: Point[]
  montants: Segment[]
  /** Hauteurs marquées sur les perpendiculaires de cette division. */
  marques: Point[]
}

/** Les treize divisions d'une longueur donnée, avec ce que l'élève y a construit. */
export function colonnesDe(traits: readonly Trait[], b: Biais, depart: Depart, longueur: number): Colonne[] {
  const { a } = depart
  const marques = piedsMarques(traits, depart)
  const verticaux = traits.filter(estSegment).filter((t) => estMontant(t, b, a) && t.a.x >= a.x - PRECISION)
  const autres = traits.filter((t) => !verticaux.includes(t as Segment))
  return COLONNES.map((k) => {
    const attendu = a.x + (k * longueur) / DIVISIONS
    const pieds = k === 0 ? [a] : marques.filter((p) => Math.abs(p.x - attendu) <= TOLERANCE)
    const montants = verticaux.filter(
      (s) => pieds.some((p) => distanceDroite(p, s.a, s.b) <= PRECISION) && Math.max(s.a.y, s.b.y) >= a.y - TOLERANCE,
    )
    const hauts: Point[] = []
    for (const s of montants) {
      for (const p of autres.flatMap((t) => intersections(s, t))) if (a.y - p.y > TOLERANCE) ajouterSans(hauts, p)
    }
    return { pieds, montants, marques: hauts }
  })
}

const colonnesJustes = (traits: readonly Trait[], b: Biais, depart: Depart) =>
  colonnesDe(traits, b, depart, longueurDeveloppee(viroleDe(b)))

/** Hauteurs justes de chaque division, à la tolérance près. */
const justes = (c: Colonne, hauteur: number, { a }: Depart) =>
  c.marques.filter((p) => Math.abs(a.y - p.y - hauteur) <= TOLERANCE)

/** Croisement par lequel passe la courbe sur chaque division, ou null. */
export function passages(c: Courbe, colonnes: readonly Colonne[]): (Point | null)[] {
  return colonnes.map(({ marques }) => marques.find((m) => c.points.some((p) => distance(m, p) <= PRECISION)) ?? null)
}

/** Les points cliqués vont d'un bord à l'autre, sans retour en arrière. */
export const enOrdre = ({ points }: Courbe) => {
  const pas = points.slice(1).map((p, i) => Math.sign(p.x - points[i]!.x))
  return pas.every((s) => s === pas[0])
}

function courbeJuste(c: Courbe, colonnes: readonly Colonne[], b: Biais, depart: Depart): boolean {
  const hauteurs = hauteursBiais(b)
  const exacte = solutionBiais(b, depart).find(estCourbe)!
  return (
    enOrdre(c) &&
    colonnes.every((col, k) =>
      justes(col, hauteurs[k]!, depart).some((m) => c.points.some((p) => distance(m, p) <= PRECISION)),
    ) &&
    c.points.every((p) => ecartTrait(p, exacte) <= 1.5 * TOLERANCE)
  )
}

// --- Vérification ---------------------------------------------------------------------

/** « 1, 2 et 5 » : numéros de génératrices, sans répéter la première. */
const enumerer = (rangs: readonly number[]) => {
  const noms = [...new Set(rangs.map(numero))]
  return noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}` : (noms[0] ?? '')
}
/** « la perpendiculaire 4 », ou « les perpendiculaires 2 et 4 ». */
const perpendiculaires = (rangs: readonly number[]) =>
  `${new Set(rangs.map(numero)).size > 1 ? 'les perpendiculaires' : 'la perpendiculaire'} ${enumerer(rangs)}`
const mm = (n: number) => `${ecrireNombre(n, 1)} mm`
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** Rayons des cercles de fibre neutre tracés par l'élève. */
const rayonsNeutres = (traits: readonly Trait[], { centre, rayon }: Vues) =>
  traits
    .filter(estArc)
    .filter((t) => distance(t.centre, centre) <= PRECISION && Math.abs(t.rayon - rayon) <= ECART_RAYON)
    .map((t) => t.rayon)

/** Divisions du cercle construites. Une seule moitié suffit : l'autre donne les mêmes hauteurs. */
function divisionsFaites(points: readonly Point[], vues: Vues, rayon: number): number[] {
  const construit = (k: number) => points.some((p) => distance(p, division(vues, rayon, k)) <= PRECISION)
  return DEVANT.filter((k) => construit(k) || construit(DIVISIONS - k))
}

function verifierDivision(traits: readonly Trait[], b: Biais, vues: Vues): Resultat {
  const points = toutesIntersections([...vues.donnes, ...traits])
  const rayons = rayonsNeutres(traits, vues)
  const faites = rayons.map((r) => divisionsFaites(points, vues, r))
  if (faites.some((f) => f.length === DEVANT.length)) return JUSTE

  const { diametreExterieur: d, epaisseur: e } = b
  const divise = (r: number) => divisionsFaites(points, vues, r).length > 3
  if (divise(d / 2) || divise(d / 2 - e)) {
    return faux(
      `Vous avez divisé le cercle ${divise(d / 2) ? 'extérieur' : 'intérieur'}. Quel cercle garde sa longueur au cintrage ?`,
      surPoints([vues.centre]),
    )
  }
  if (rayons.length === 0) {
    const centres = traits.filter(estArc).filter((t) => distance(t.centre, vues.centre) <= PRECISION)
    return centres.length > 0
      ? faux(
          `Ce cercle a le bon centre, mais son rayon de ${mm(centres[0]!.rayon)} n’est pas celui de la fibre neutre. ${
            Math.abs(centres[0]!.rayon - 2 * vues.rayon) <= 1
              ? 'C’est le diamètre moyen : le rayon en est la moitié.'
              : 'Repartez du diamètre moyen que vous avez calculé.'
          }`,
          surTraits(centres),
        )
      : faux('Le cercle de fibre neutre n’est pas encore tracé sur la vue de dessus.', surPoints([vues.centre]))
  }
  const n = Math.max(...faites.map((f) => f.length))
  return faux(
    n <= 3
      ? 'Le cercle de fibre neutre est tracé. Il reste à le diviser : les axes donnent déjà quatre points.'
      : `Il manque encore ${pluriel(DEVANT.length - n, 'division')} sur la moitié du cercle. Deux points voisins sont écartés de 30°.`,
  )
}

function verifierGeneratrices(traits: readonly Trait[], b: Biais, vues: Vues): Resultat {
  const marques = [...vues.donnes, ...traits].flatMap((t) => (t === vues.coupe ? [] : intersections(vues.coupe, t)))
  const manquantes = (r: number) =>
    DEVANT.filter((k) => {
      const p = auDessus(vues, division(vues, r, k).x)
      return !marques.some((m) => distance(m, p) <= PRECISION)
    })
  const essais = rayonsNeutres(traits, vues).map((r) => ({ r, rangs: manquantes(r) }))
  if (essais.some((e) => e.rangs.length === 0)) return JUSTE
  const { r, rangs } = essais.sort((x, y) => x.rangs.length - y.rangs.length)[0]!

  const verticaux = traits.filter((t): t is Segment => estSegment(t) && Math.abs(t.a.x - t.b.x) <= PRECISION)
  const courts = verticaux.filter(
    (t) =>
      intersections(vues.coupe, t).length === 0 &&
      rangs.some((k) => Math.abs(t.a.x - division(vues, r, k).x) <= PRECISION),
  )
  if (courts.length > 0) {
    return faux('Ce trait est bien placé, mais il s’arrête avant la coupe. Prolongez-le.', surTraits(courts))
  }
  // Les traits partis du cercle extérieur donneraient des hauteurs prises sur l'extérieur de la tôle.
  const exterieurs = verticaux.filter((t) =>
    [1, 2, 4, 5].some((k) => Math.abs(t.a.x - division(vues, b.diametreExterieur / 2, k).x) <= PRECISION),
  )
  if (exterieurs.length > 0) {
    return faux(
      'Ces traits partent du cercle extérieur. Les divisions sont sur la fibre neutre.',
      surTraits(exterieurs),
    )
  }
  const penches = traits
    .filter(estSegment)
    .filter(
      (t) =>
        !verticaux.includes(t) &&
        intersections(vues.coupe, t).length > 0 &&
        rangs.some((k) => [k, DIVISIONS - k].some((j) => ecartTrait(division(vues, r, j), t) <= PRECISION)),
    )
  if (penches.length > 0) {
    return faux('Ce trait part d’un bon point, mais il n’est pas parallèle à l’axe de la virole.', surTraits(penches))
  }
  return faux(
    `${rangs.length > 1 ? `Il manque les génératrices ${enumerer(rangs)}` : `Il manque la génératrice ${enumerer(rangs)}`} : chaque division du cercle doit remonter jusqu’à la coupe.`,
    surPoints(rangs.map((k) => division(vues, r, k))),
  )
}

function verifierReport(traits: readonly Trait[], b: Biais, depart: Depart): Resultat {
  const { a } = depart
  const virole = viroleDe(b)
  const longueur = longueurDeveloppee(virole)
  const colonnes = colonnesJustes(traits, b, depart)
  if (colonnes.every((c) => c.pieds.length > 0)) return JUSTE

  const marques = piedsMarques(traits, depart).slice(1)
  /** Seuls ces traits peuvent expliquer l'erreur : les autres appartiennent aux vues. */
  const surLigne = (t: Trait) =>
    intersections(depart.ligne, t).length > 0 ||
    (t.type === 'segment' && [t.a, t.b].every((p) => ecartTrait(p, depart.ligne) <= PRECISION))
  // La corde d'un douzième est plus courte que l'arc : l'écart s'ajoute à chaque report.
  const corde = 2 * (diametreMoyen(virole) / 2) * Math.sin(Math.PI / DIVISIONS)
  const cordes = COLONNES.slice(1).filter((k) => marques.some((p) => Math.abs(p.x - a.x - k * corde) <= 0.1))
  if (cordes.length >= 6) {
    return faux(
      `Vous avez reporté la corde entre deux divisions du cercle. Une corde est plus courte que son arc : au bout de douze, il manque ${mm(longueur - 12 * corde)}. Partez de la longueur calculée.`,
      surPoints(marques),
    )
  }
  if (colonnes[DIVISIONS]!.pieds.length === 0) {
    const loin = Math.max(0, ...marques.map((p) => p.x - a.x))
    return marques.length > 1 && loin < longueur - TOLERANCE
      ? faux(
          `Le dernier point marqué est à ${mm(loin)} de A. Le bout B, à la longueur développée, n’est pas encore marqué.`,
          surPoints(marques.filter((p) => p.x - a.x === loin)),
        )
      : verifierLongueur(traits.filter(surLigne), virole, depart)
  }
  const manque = colonnes.filter((c) => c.pieds.length === 0).length
  const egares = marques.filter((p) => !colonnes.some((c) => c.pieds.some((q) => distance(p, q) <= PRECISION)))
  if (egares.length > 0) {
    return faux(
      `B est juste, mais ${egares.length > 1 ? 'ces points ne tombent pas sur des divisions' : 'ce point ne tombe pas sur une division'}. Il faut douze parties égales entre A et B.`,
      surPoints(egares),
    )
  }
  return faux(`B est juste. Il manque encore ${pluriel(manque, 'division')} entre A et B, pour en avoir douze égales.`)
}

function verifierMontants(traits: readonly Trait[], b: Biais, depart: Depart): Resultat {
  const { a } = depart
  const colonnes = colonnesJustes(traits, b, depart)
  const vides = COLONNES.filter((k) => colonnes[k]!.montants.length === 0)
  if (vides.length === 0) return JUSTE

  const pieds = vides.map((k) => colonnes[k]!.pieds[0]!)
  const longs = traits.filter(estSegment).filter((s) => distance(s.a, s.b) >= 20)
  const touche = (s: Segment, ecart: number) => pieds.some((p) => ecartTrait(p, s) <= ecart)
  const vertical = (s: Segment) => Math.abs(s.a.x - s.b.x) <= PRECISION
  const dessous = longs.filter((s) => vertical(s) && touche(s, PRECISION) && Math.max(s.a.y, s.b.y) > a.y + 20)
  if (dessous.length > 0) {
    return faux(
      'Ces perpendiculaires descendent sous la ligne. Tracez-les au-dessus, en face de la vue.',
      surTraits(dessous),
    )
  }
  const courts = longs.filter((s) => vertical(s) && touche(s, PRECISION))
  if (courts.length > 0) {
    return faux(
      'Cette perpendiculaire est bien trop courte pour les hauteurs de la virole. Prolongez-la.',
      surTraits(courts),
    )
  }
  const couche = (s: Segment) => [s.a, s.b].every((p) => Math.abs(p.y - a.y) <= PRECISION)
  const penches = longs.filter((s) => !vertical(s) && !couche(s) && touche(s, PRECISION))
  if (penches.length > 0) {
    return faux('Ce trait passe par une division, mais il n’est pas perpendiculaire à AB.', surTraits(penches))
  }
  const aCote = longs.filter((s) => estMontant(s, b, a) && touche(s, 3))
  if (aCote.length > 0) {
    return faux('Ce trait passe à côté de la division. Attendez le carré vert avant de cliquer.', surTraits(aCote))
  }
  return faux(
    vides.length === COLONNES.length
      ? 'Il n’y a pas encore de perpendiculaire aux divisions de AB.'
      : `Il manque encore ${pluriel(vides.length, 'perpendiculaire')} sur treize, bords compris.`,
    surPoints(pieds),
  )
}

/** Hauteurs lues à l'envers : le développé commence alors sur la génératrice la plus longue. */
export function commenceParLaPlusLongue(marques: readonly (readonly Point[])[], b: Biais, { a }: Depart): boolean {
  const envers = hauteursBiais({ ...b, grande: b.petite, petite: b.grande })
  return marques.every((ps, k) => ps.some((p) => Math.abs(a.y - p.y - envers[k]!) <= TOLERANCE))
}

const JOINT_LONG =
  'Votre développé commence par la génératrice la plus longue. L’énoncé place le joint sur la plus courte.'

function verifierHauteurs(traits: readonly Trait[], b: Biais, depart: Depart): Resultat {
  const { a } = depart
  const hauteurs = hauteursBiais(b)
  const colonnes = colonnesJustes(traits, b, depart)
  const fautives = COLONNES.filter((k) => justes(colonnes[k]!, hauteurs[k]!, depart).length === 0)
  if (fautives.length === 0) return JUSTE
  if (
    commenceParLaPlusLongue(
      colonnes.map((c) => c.marques),
      b,
      depart,
    )
  ) {
    return faux(JOINT_LONG, surPoints([colonnes[0]!.pieds[0]!, colonnes[DIVISIONS]!.pieds[0]!]))
  }

  const sommet = (s: Segment) => a.y - Math.min(s.a.y, s.b.y)
  const courtes = fautives.filter((k) => colonnes[k]!.montants.every((s) => sommet(s) < hauteurs[k]! - TOLERANCE))
  if (courtes.length > 0) {
    return faux(
      new Set(courtes.map(numero)).size > 1
        ? `Les perpendiculaires ${enumerer(courtes)} s’arrêtent avant la hauteur de leur génératrice. Prolongez-les.`
        : `La perpendiculaire ${enumerer(courtes)} s’arrête avant la hauteur de sa génératrice. Prolongez-la.`,
      surTraits(courtes.flatMap((k) => colonnes[k]!.montants)),
    )
  }
  if (colonnes.every((c) => c.marques.length === 0)) {
    return faux('Aucune hauteur n’est encore reportée sur les perpendiculaires.', surPoints([a]))
  }
  // Une seule marque : c'est celle que l'élève a voulue, sauf si une ligne de rappel ne fait que passer.
  const rappels = traits.filter(estSegment).filter((s) => Math.abs(s.a.x - s.b.x) > longueurDeveloppee(viroleDe(b)) / 8)
  const seule = fautives.find((k) => {
    const [p, ...autres] = colonnes[k]!.marques
    return p && autres.length === 0 && !rappels.some((s) => ecartTrait(p, s) <= PRECISION)
  })
  if (seule !== undefined) {
    const p = colonnes[seule]!.marques[0]!
    const h = a.y - p.y
    const cotee = [b.petite, b.grande].find((c) => Math.abs(h - c) <= 0.05)
    return faux(
      `Sur la perpendiculaire ${numero(seule)}, ce point est à ${mm(h)}. ${
        cotee !== undefined && [0, 6, 12].includes(seule)
          ? 'C’est la cote prise à l’extérieur de la tôle. La génératrice, elle, est sur la fibre neutre.'
          : `Mesurez de nouveau la génératrice ${numero(seule)} sur la vue de face, de la base à la coupe.`
      }`,
      surPoints([p]),
    )
  }
  return faux(
    `La hauteur de la génératrice manque sur ${perpendiculaires(fautives)}.`,
    surPoints(fautives.map((k) => colonnes[k]!.pieds[0]!)),
  )
}

function verifierCourbe(traits: readonly Trait[], b: Biais, depart: Depart): Resultat {
  const { a } = depart
  const hauteurs = hauteursBiais(b)
  const colonnes = colonnesJustes(traits, b, depart)
  const courbes = traits.filter(estCourbe)
  if (courbes.some((c) => courbeJuste(c, colonnes, b, depart))) return JUSTE

  const c = courbes.at(-1)
  if (!c) {
    const bons = colonnes.map((col, k) => justes(col, hauteurs[k]!, depart))
    const droits = traits
      .filter(estSegment)
      .filter((s) =>
        bons.slice(1).some((ps, k) => [bons[k]!, ps].every((q) => q.some((p) => ecartTrait(p, s) <= PRECISION))),
      )
      .filter((s) => Math.abs(s.a.y - s.b.y) > PRECISION)
    return droits.length > 0
      ? faux(
          'Le bord de la tôle est une courbe, pas une suite de traits droits. Prenez l’outil « Courbe ».',
          surTraits(droits),
        )
      : faux('Les treize hauteurs sont justes. Il reste à les relier avec l’outil « Courbe ».')
  }
  if (!enOrdre(c)) {
    return faux('La courbe revient en arrière. Cliquez les points dans l’ordre, d’un bord à l’autre.', surTraits([c]))
  }
  const surDivision = (k: number) =>
    c.points.find((p) => colonnes[k]!.pieds.some((q) => Math.abs(p.x - q.x) <= TOLERANCE))
  const passe = passages(c, colonnes)
  if (
    commenceParLaPlusLongue(
      passe.map((p) => (p ? [p] : [])),
      b,
      depart,
    )
  )
    return faux(JOINT_LONG, surTraits([c]))
  const sautees = COLONNES.filter((k) => !surDivision(k))
  if (sautees.length > 0) {
    return faux(
      courbes.length > 1
        ? 'Tracez la courbe en une seule fois, d’un bord à l’autre : sinon, elle fait un angle aux raccords.'
        : `La courbe ne passe pas par un point sur ${perpendiculaires(sautees)}.`,
      surPoints(sautees.map((k) => colonnes[k]!.pieds[0]!)),
    )
  }
  const lieu = (k: number) => passe[k] ?? surDivision(k)!
  const mauvais = COLONNES.filter((k) => Math.abs(a.y - lieu(k).y - hauteurs[k]!) > TOLERANCE)
  if (mauvais.length > 0) {
    return faux(
      `Sur ${perpendiculaires(mauvais)}, la courbe n’est pas à la hauteur de la génératrice de même numéro.`,
      surPoints(mauvais.map(lieu)),
    )
  }
  const manques = COLONNES.filter((k) => !passe[k])
  return faux(
    'La courbe passe tout près des bons points, mais pas exactement dessus. Agrandissez le dessin et attendez le carré vert à chaque clic.',
    surPoints(manques.map((k) => surDivision(k)!)),
  )
}

/** Étapes tracées, après la lecture des cotes et le calcul (décision D135). */
export function etapesBiais(b: Biais, { depart, vues }: FeuilleBiais): Etape[] {
  // Si le développé est déjà juste, peu importe la méthode suivie (décision D22).
  const fini = (traits: readonly Trait[]) => {
    const colonnes = colonnesJustes(traits, b, depart)
    return traits.some((t) => estCourbe(t) && courbeJuste(t, colonnes, b, depart))
  }
  const ou =
    (verifier: (traits: readonly Trait[]) => Resultat) =>
    (traits: readonly Trait[]): Resultat =>
      fini(traits) ? JUSTE : verifier(traits)
  return [
    {
      titre: 'Diviser le cercle en 12',
      consigne: 'Sur la vue de dessus, tracez le cercle de fibre neutre et divisez-le en douze parties égales.',
      verifier: ou((traits) => verifierDivision(traits, b, vues)),
      question: 'Que se passe-t-il si l’on porte le rayon d’un cercle sur ce cercle, à partir d’un axe ?',
      methode:
        'Cercle : cliquez le centre, puis tapez le rayon moyen, soit la moitié du Ø moyen, et Entrée. Avec Arc et le même rayon, coupez ce cercle depuis ses quatre croisements avec les axes. Une moitié suffit : l’autre donne les mêmes hauteurs.',
    },
    {
      titre: 'Mener les génératrices',
      consigne: 'De chaque division, remontez un trait vertical jusqu’à la coupe, sur la vue de face.',
      verifier: ou((traits) => verifierGeneratrices(traits, b, vues)),
      question: 'Sur la vue de face, où se trouve un point que l’on voit sur la vue de dessus ?',
      methode:
        'Prenez « Trait d’équerre » et cliquez la base de la vue de face. Cliquez une division, puis un endroit au-dessus de la coupe. Deux divisions l’une au-dessus de l’autre donnent le même trait. L’axe de la vue est déjà la génératrice du milieu.',
    },
    {
      titre: 'Reporter la longueur et la diviser en 12',
      consigne: 'Sur la ligne de départ, marquez douze parties égales de A jusqu’à B, à la longueur développée.',
      verifier: ou((traits) => verifierReport(traits, b, depart)),
      question:
        'Combien mesure un douzième de la longueur développée ? Et que devient un petit arrondi reporté douze fois ?',
      methode:
        'Dans la case « Longueur », ajoutez « / 12 » derrière le résultat, puis Entrée : la valeur exacte est imposée. Avec Segment, cliquez A puis un endroit de la ligne : un petit trait marque le point. Repartez de ce point, douze fois. Vous pouvez aussi marquer B, puis diviser AB par des parallèles.',
    },
    {
      titre: 'Élever les perpendiculaires',
      consigne: 'Élevez une perpendiculaire à chaque division, au-dessus de la ligne, de A jusqu’à B compris.',
      verifier: ou((traits) => verifierMontants(traits, b, depart)),
      question: 'Combien de bords et de génératrices faut-il pour douze parties ?',
      methode:
        'Libérez le cadenas. Prenez « Trait d’équerre » et cliquez la ligne de départ. Cliquez une division, puis un endroit plus haut que la grande hauteur. Il en faut treize : la première et la dernière se rejoignent une fois la virole soudée.',
    },
    {
      titre: 'Reporter les hauteurs',
      consigne:
        'Reportez la hauteur de chaque génératrice sur la perpendiculaire de même numéro. Le joint est sur la plus courte.',
      verifier: ou((traits) => verifierHauteurs(traits, b, depart)),
      question:
        'La base du développé est en face de celle de la vue. Que donne un trait horizontal parti de la coupe ?',
      methode:
        'À l’équerre : de chaque point de la coupe, menez un trait horizontal à travers le développé. Sept traits suffisent. Ou au compas : mesurez chaque génératrice, de la base à la coupe, puis portez cette longueur avec Arc depuis la division de même numéro. Dans les deux cas, numérotez 1 la plus courte.',
    },
    {
      titre: 'Tracer la courbe',
      consigne: 'Reliez les treize points avec l’outil « Courbe », en une seule fois, d’un bord à l’autre.',
      verifier: ou((traits) => verifierCourbe(traits, b, depart)),
      question: 'En partant du joint, la hauteur monte-t-elle ou descend-elle d’abord ?',
      methode:
        'Prenez « Courbe ». Cliquez le point de la perpendiculaire 1, puis 2, 3… jusqu’à la dernière, et Entrée pour finir. Les hauteurs montent jusqu’à la 7, puis redescendent. Agrandissez avec la molette si des croisements sont trop proches.',
    },
  ]
}

// --- Numéros écrits sur la feuille ----------------------------------------------------

/** Numéros des génératrices, sur chaque vue déjà construite. `faites` compte les étapes tracées réussies. */
export function numeroter(b: Biais, { depart: { a }, vues }: FeuilleBiais, faites: number): Etiquette[] {
  const longueur = longueurDeveloppee(viroleDe(b))
  const etiquettes: Etiquette[] = []
  if (faites >= 1) {
    for (const k of COLONNES.slice(0, DIVISIONS)) {
      const p = division(vues, b.diametreExterieur / 2, k)
      const angle = (k * 2 * Math.PI) / DIVISIONS
      etiquettes.push({ nom: numero(k), position: p, vers: { x: Math.cos(angle), y: Math.sin(angle) } })
    }
  }
  if (faites >= 2) {
    for (const k of DEVANT) {
      const p = auDessus(vues, division(vues, vues.rayon, k).x)
      etiquettes.push({ nom: numero(k), position: p, vers: { x: 0.3, y: -1 } })
    }
  }
  if (faites >= 3) {
    for (const k of COLONNES) {
      etiquettes.push({
        nom: numero(k),
        position: { x: a.x + (k * longueur) / DIVISIONS, y: a.y },
        vers: { x: 0, y: 1.2 },
      })
    }
    etiquettes.push({ nom: 'B', position: { x: a.x + longueur, y: a.y }, vers: { x: 1, y: -0.8 } })
  }
  return etiquettes
}
