import type { Donnees } from '../dessin/Feuille'
import { intersections } from '../geometrie/intersections'
import { PRECISION } from '../niveaux/mediatrice'
import {
  distanceDroite,
  arc,
  cercle,
  distance,
  normaliserAngle,
  segment,
  type Arc,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'

/**
 * Description d'une construction, geste par geste (décision D114). La vérification, l'exemple animé,
 * l'examen et l'image du menu en découlent. Un geste ne peut s'appuyer que sur des points donnés ou
 * déjà construits : les tests le contrôlent.
 */
export interface Geste {
  trait: Trait
  /** Points cliqués : centre et rayon de l'arc, ou points de la droite. */
  appuis: Point[]
  /** Rayon choisi par l'élève : il ne peut pas servir à expliquer une erreur. */
  libre: boolean
}

export type Exigence =
  /** Croisement à construire. `tolerance` : seulement pour un point qui dépend d'un calcul arrondi. */
  | { type: 'point'; point: Point; tolerance?: number }
  /** Droite trouvée : un croisement sur elle, ailleurs qu'en `sauf`, ou un trait posé dessus. */
  | { type: 'ligne'; a: Point; b: Point; sauf: Point }
  /** Condition propre à l'exercice, avec son message. */
  | { type: 'condition'; remplie: (points: readonly Point[]) => boolean; message: string }
  /**
   * Trait du résultat, à recouvrir d'un bout à l'autre par n'importe quel trait, même plus long (D118).
   * S'il n'est pas borné, c'est une droite ou un côté d'angle : il suffit de recouvrir les points de `passe`.
   */
  | { type: 'trait'; trait: Trait; passe: Point[]; borne: boolean; tolerance?: number }

export interface EtapeTrace {
  titre: string
  consigne: string
  question: string
  methode: string
  gestes: Geste[]
  exigences: Exigence[]
}

export const FEUILLE = { largeur: 420, hauteur: 297 }

// --- Calcul de points ---------------------------------------------------------------------

export const pol = (c: Point, r: number, degres: number): Point => ({
  x: c.x + r * Math.cos((degres * Math.PI) / 180),
  y: c.y - r * Math.sin((degres * Math.PI) / 180),
})
/** Direction de a vers b, en degrés, le sens positif montant. */
export const cap = (a: Point, b: Point) => (Math.atan2(a.y - b.y, b.x - a.x) * 180) / Math.PI
export const entre = (a: Point, b: Point, k = 0.5): Point => ({ x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) })
const proche = (points: Point[], p: Point): Point => {
  const [q] = [...points].sort((a, b) => distance(a, p) - distance(b, p))
  if (!q) throw new Error('Croisement attendu introuvable')
  return q
}
/** Croisement de deux droites illimitées. */
export function dd(a: Point, b: Point, c: Point, d: Point): Point {
  const det = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x)
  return entre(a, b, ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / det)
}
/** Croisement de deux cercles, le plus proche de `vers`. */
export const cc = (a: Point, r: number, b: Point, s: number, vers: Point) =>
  proche(intersections(cercle(a, r), cercle(b, s)), vers)
/** Croisement d'une droite illimitée et d'un cercle, le plus proche de `vers`. */
export const dc = (a: Point, b: Point, c: Point, r: number, vers: Point) =>
  proche(
    intersections(segment(entre(a, b, -2000 / distance(a, b)), entre(a, b, 2000 / distance(a, b))), cercle(c, r)),
    vers,
  )
export const pied = (p: Point, a: Point, b: Point): Point =>
  entre(a, b, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / distance(a, b) ** 2)

/** Arc de centre c allant de a à b en passant du côté de m. */
export function arcPar(c: Point, a: Point, b: Point, m: Point): Arc {
  const angle = (p: Point) => Math.atan2(p.y - c.y, p.x - c.x)
  const [d, f] = normaliserAngle(angle(m) - angle(a)) < normaliserAngle(angle(b) - angle(a)) ? [a, b] : [b, a]
  return arc(c, distance(c, a), angle(d), normaliserAngle(angle(f) - angle(d)))
}

/** Côtés d'un polygone, dans l'ordre des sommets. */
export const cotes = (s: readonly Point[]) => s.map((p, i) => segment(p, s[(i + 1) % s.length]!))

/** Le résultat ressort en orange sur les modèles et les corrections. */
const fort = <T extends Trait>(t: T): T => ({ ...t, crayon: 'fort' })

// --- Plan ----------------------------------------------------------------------------------

/** Espaces insécables du français : « ? », « : » ou « ; » ne passent jamais seuls à la ligne. */
export const insecables = (texte: string) => texte.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')

export class Plan {
  points: { nom: string; position: Point }[] = []
  donnes: Trait[] = []
  cotes: NonNullable<Donnees['cotes']>[number][] = []
  etapes: EtapeTrace[] = []
  /** Traits du résultat, pour l'image du menu et la correction. */
  resultat: Trait[] = []
  /** Phrase de fin qui dépend des cotes du tirage. */
  remarque = ''
  /** Phrase d'énoncé qui dépend des cotes du tirage. */
  precision = ''
  readonly equerre: boolean

  constructor(equerre: boolean) {
    this.equerre = equerre
  }

  get donnees(): Donnees {
    return { ...FEUILLE, points: this.points, traits: this.donnes, cotes: this.cotes }
  }

  // Données de l'exercice
  point(nom: string, position: Point): Point {
    this.points.push({ nom, position })
    return position
  }
  donner<T extends Trait>(trait: T): T {
    this.donnes.push(trait)
    return trait
  }
  /** Longueur donnée par un segment dont les deux bouts sont nommés. */
  longueur(nom: string, x: number, y: number, l: number): number {
    const [a, b] = [this.point(nom, { x, y }), this.point(`${nom}′`, { x: x + l, y })]
    this.donner(segment(a, b))
    this.mesures.set(l, [a, b])
    return l
  }
  private mesures = new Map<number, [Point, Point]>()

  etape(titre: string, consigne: string, question: string, methode: string): this {
    const [t, c, q, m] = [titre, consigne, question, methode].map(insecables) as [string, string, string, string]
    this.etapes.push({ titre: t, consigne: c, question: q, methode: m, gestes: [], exigences: [] })
    return this
  }
  private get courante(): EtapeTrace {
    return this.etapes.at(-1)!
  }
  geste<T extends Trait>(trait: T, appuis: Point[], libre = false): T {
    this.courante.gestes.push({ trait, appuis, libre })
    return trait
  }

  // Gestes simples
  /** Cercle entier. Le rayon vient d'un point du cercle ou d'une longueur déjà mesurable. */
  cercle(c: Point, r: Point | number, libre = false): number {
    const rayon = typeof r === 'number' ? r : distance(c, r)
    this.geste(cercle(c, rayon), [c, ...this.origine(r)], libre)
    return rayon
  }
  /** Petits coups de compas de même rayon, un vers chaque point. */
  coup(c: Point, r: Point | number, vers: Point[], libre = false): void {
    const rayon = typeof r === 'number' ? r : distance(c, r)
    const demi = Math.min(0.35, 14 / rayon)
    for (const q of vers) {
      this.geste(arc(c, rayon, Math.atan2(q.y - c.y, q.x - c.x) - demi, 2 * demi), [c, ...this.origine(r)], libre)
    }
  }
  private origine(r: Point | number): Point[] {
    return typeof r === 'number' ? (this.mesures.get(r) ?? []) : [r]
  }
  /** Longueur prise entre deux points, pour la reporter au compas. */
  prendre(a: Point, b: Point): number {
    const l = distance(a, b)
    this.mesures.set(l, [a, b])
    return l
  }
  /** Trait fin par deux points, prolongé de part et d'autre (en mm). */
  ligne(a: Point, b: Point, avant = 0, apres = avant): Segment {
    const n = distance(a, b)
    return this.geste(segment(jusquAuBord(entre(a, b, -avant / n), b), jusquAuBord(entre(a, b, 1 + apres / n), a)), [
      a,
      b,
    ])
  }

  // Constructions de base, déjà apprises : à l'équerre si elle est permise, sinon au compas
  mediatrice(a: Point, b: Point, avant = 10, apres = avant): [Point, Point] {
    const r = 0.68 * distance(a, b)
    const haut = cc(a, r, b, r, pol(entre(a, b), 1, cap(a, b) + 90))
    const bas = cc(a, r, b, r, pol(entre(a, b), 1, cap(a, b) - 90))
    if (dansFeuille(bas) && dansFeuille(haut)) {
      this.coup(a, r, [haut, bas], true)
      this.coup(b, r, [haut, bas], true)
      this.ligne(bas, haut, avant, apres)
      return [bas, haut]
    }
    // Un croisement sortirait de la feuille : les deux se font alors du même côté, avec deux ouvertures.
    const s = 0.56 * distance(a, b)
    const dedans = dansFeuille(haut) ? haut : bas
    const second = cc(a, s, b, s, dedans)
    for (const [q, rayon] of [
      [dedans, r],
      [second, s],
    ] as const) {
      this.coup(a, rayon, [q], true)
      this.coup(b, rayon, [q], true)
    }
    const sens = cap(bas, haut)
    this.geste(segment(jusquAuBord(pol(bas, -avant, sens), haut), jusquAuBord(pol(haut, apres, sens), bas)), [
      second,
      dedans,
    ])
    return [bas, haut]
  }
  /** Perpendiculaire à ab passant par o, sur `haut` mm d'un côté et `bas` de l'autre. */
  perpendiculaire(o: Point, a: Point, b: Point, haut: number, bas = 0): [Point, Point] {
    const d = cap(a, b) + 90
    const [q, q2] = [pol(o, haut, d), pol(o, -bas, d)]
    if (this.equerre) {
      this.geste(segment(q2, q), [o])
      return [q2, q]
    }
    const h = distance(o, pied(o, a, b))
    const r = h > 1 ? h * 1.4 : 30
    const [m, n] = [dc(a, b, o, r, entre(a, b, -5)), dc(a, b, o, r, entre(a, b, 6))]
    this.coup(o, r, [m, n], true)
    const s = distance(m, n) * 0.8
    const [x, y] = [cc(m, s, n, s, pol(o, 900, d)), cc(m, s, n, s, pol(o, -900, d))]
    this.coup(m, s, [x, y], true)
    this.coup(n, s, [x, y], true)
    const [avance, recul] = [Math.max(haut, distance(o, x)), Math.max(bas, distance(o, y))]
    this.geste(segment(pol(o, -recul, d), pol(o, avance, d)), [x, y])
    return [pol(o, -recul, d), pol(o, avance, d)]
  }
  /** Parallèle à ab passant par p, de `avant` mm avant p à `apres` mm après, dans le sens de a vers b. */
  parallele(p: Point, a: Point, b: Point, avant: number, apres: number): [Point, Point] {
    const d = cap(a, b)
    const bouts: [Point, Point] = [pol(p, -avant, d), pol(p, apres, d)]
    if (this.equerre) {
      const h = pied(p, a, b)
      this.geste(segment(h, entre(h, p, 1 + 8 / distance(h, p))), [p])
      this.geste(segment(...bouts), [p])
      return bouts
    }
    const q = pol(p, distance(a, b), d)
    this.coup(p, this.prendre(a, b), [q])
    this.coup(b, this.prendre(a, p), [q])
    this.geste(segment(...bouts), [p, q])
    return bouts
  }
  /** Croisement sur la bissectrice de l'angle de sommet s, puis trait fin si `longueur` est donnée. */
  bissectrice(s: Point, a: Point, b: Point, longueur = 0, rayon = 40): Point {
    const [m, n] = [entre(s, a, rayon / distance(s, a)), entre(s, b, rayon / distance(s, b))]
    this.coup(s, rayon, [m, n], true)
    const r = Math.max(0.75 * distance(m, n), 25)
    const q = cc(m, r, n, r, entre(s, entre(m, n), 50))
    this.coup(m, r, [q], true)
    this.coup(n, r, [q], true)
    if (longueur > 0) this.geste(segment(s, entre(s, q, longueur / distance(s, q))), [s, q])
    return q
  }
  /** Reporte l'angle (s, a, b) en t, à partir du côté qui passe par u, vers le haut (1) ou le bas (−1). */
  report(s: Point, a: Point, b: Point, t: Point, u: Point, sens: number, longueur = 0, rayon = 45): Point {
    const [m, n] = [entre(s, a, rayon / distance(s, a)), entre(s, b, rayon / distance(s, b))]
    const v = entre(t, u, rayon / distance(t, u))
    let ouverture = Math.abs(cap(s, b) - cap(s, a)) % 360
    if (ouverture > 180) ouverture = 360 - ouverture
    const q = pol(t, rayon, cap(t, u) + sens * ouverture)
    this.coup(s, rayon, [m, n], true)
    this.coup(t, rayon, [v, q], true)
    this.coup(v, this.prendre(m, n), [q], true)
    if (longueur > 0) this.geste(segment(t, entre(t, q, longueur / rayon)), [t, q])
    return q
  }

  // Ce que l'étape demande
  construire(...points: Point[]): void {
    this.courante.exigences.push(...points.map((point) => ({ type: 'point' as const, point })))
  }
  construireA(tolerance: number, ...points: Point[]): void {
    this.courante.exigences.push(...points.map((point) => ({ type: 'point' as const, point, tolerance })))
  }
  /** Un croisement quelconque sur la droite ab, ailleurs qu'en `sauf`. */
  construireSur(a: Point, b: Point, sauf: Point = a): void {
    this.courante.exigences.push({ type: 'ligne', a, b, sauf })
  }
  condition(message: string, remplie: (points: readonly Point[]) => boolean): void {
    this.courante.exigences.push({ type: 'condition', message, remplie })
  }

  private finir(t: Trait, borne: boolean, appuis: Point[], passe: Point[], tolerance?: number): void {
    const f = fort(t)
    this.resultat.push(f)
    this.geste(f, appuis)
    this.courante.exigences.push({ type: 'trait', trait: f, passe, borne, tolerance })
  }
  /** Traits du contour : exactement d'un point à l'autre. */
  tracer(...traits: Trait[]): void {
    for (const t of traits) {
      this.finir(t, true, t.type === 'segment' ? [t.a, t.b] : t.type === 'arc' ? [t.centre] : [...t.points], [])
    }
  }
  /** Traits du résultat que la construction a déjà dessinés : rien à repasser (D118). */
  dejaTraces(...traits: Trait[]): void {
    for (const t of traits.map(fort)) {
      this.resultat.push(t)
      this.courante.exigences.push({ type: 'trait', trait: t, passe: [], borne: true })
    }
  }
  /** Repères du résultat, pour l'image et la correction : ils ne sont pas à tracer. */
  marquer(points: Point[], direction: number, taille = 8): void {
    for (const q of points)
      this.resultat.push(fort(segment(pol(q, taille / 2, direction), pol(q, -taille / 2, direction))))
  }
  polygone(...s: Point[]): void {
    this.tracer(...cotes(s))
  }
  /** Droite ou côté d'angle : elle peut dépasser, mais doit recouvrir `passe`. */
  tracerDroite(a: Point, b: Point, appuis: Point[] = [a, b], passe: Point[] = appuis, tolerance?: number): void {
    this.finir(segment(a, b), false, appuis, passe, tolerance)
  }
  /** Parallèle à ab, à la distance d, du côté `sens` (1 : à gauche en allant de a vers b). */
  aDistance(a: Point, b: Point, d: number, sens: number, k = 0.5): [Point, Point] {
    const o = entre(a, b, k)
    const q = pol(o, sens * d, cap(a, b) + 90)
    this.geste(segment(o, pol(o, sens * (d + 8), cap(a, b) + 90)), [o], true)
    this.coup(o, d, [q])
    const bouts: [Point, Point] = [pol(q, -k * distance(a, b), cap(a, b)), pol(q, (1 - k) * distance(a, b), cap(a, b))]
    this.geste(segment(...bouts), [q], true)
    return bouts
  }
}

/** Points régulièrement placés sur un cercle, à partir de p. */
export const reguliers = (c: Point, p: Point, n: number): Point[] =>
  Array.from({ length: n }, (_, i) => pol(c, distance(c, p), cap(c, p) + (360 * i) / n))

/** Vrai si deux points construits de la droite ab sont à égale distance de o, un de chaque côté. */
export const symetriques = (o: Point, a: Point, b: Point) => (points: readonly Point[]) => {
  const sur = points.filter((q) => distanceDroite(q, a, b) <= PRECISION && distance(q, o) > 1)
  return sur.some((m) => sur.some((n) => distance(n, { x: 2 * o.x - m.x, y: 2 * o.y - m.y }) <= PRECISION))
}

export const dansFeuille = ({ x, y }: Point) => x >= 0 && y >= 0 && x <= FEUILLE.largeur && y <= FEUILLE.hauteur

/** Bout `voulu` d'un trait, ramené dans la feuille en revenant vers `interieur`. */
function jusquAuBord(voulu: Point, interieur: Point): Point {
  let k = 0
  while (k < 1 && !dansFeuille(entre(voulu, interieur, k))) k += 0.01
  return entre(voulu, interieur, k)
}
