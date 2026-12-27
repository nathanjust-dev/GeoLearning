import type { Repere } from '../dessin/Feuille'
import { intersections, toutesIntersections } from '../geometrie/intersections'
import { distance, distanceDroite, estSurTrait, segment, type Arc, type Point, type Segment, type Trait } from '../geometrie/traits'
import { PRECISION } from './mediatrice'
import type { Etape, Exercice, Resultat } from './types'

/** Une droite à construire, qui part d'un point donné ou qui y passe. */
export interface Recherche {
  /** Point donné, et son nom sur la feuille. */
  p: Point
  nomP: string
  /** Nom de la droite, avec son article : « la perpendiculaire ». */
  nom: string
  /** Droites justes. Un angle peut se reporter d'un côté ou de l'autre. */
  cibles: readonly Segment[]
  /** Vrai si la droite part de p : la cible commence alors en p. */
  demi?: boolean
  /** Traits donnés, qui servent aussi à construire. */
  donnes: readonly Trait[]
}

export interface ExerciceDroite extends Exercice {
  recherche: Recherche
}

export const JUSTE: Resultat = { juste: true }
export const faux = (message: string, reperes: Repere[] = []): Resultat => ({ juste: false, message, reperes })
export const surPoints = (points: Point[]): Repere[] => points.map((point) => ({ type: 'point', point }))
export const surTraits = (traits: Trait[]): Repere[] => traits.map((trait) => ({ type: 'trait', trait }))

/** Écart (mm) sous lequel deux points construits sont trop proches pour donner une direction. */
export const TROP_PRES = 1
const LONGUEUR_MIN = 20

export const estArc = (t: Trait): t is Arc => t.type === 'arc'
const estSegment = (t: Trait): t is Segment => t.type === 'segment'
export const depuis = (traits: readonly Trait[], centre: Point) =>
  traits.filter(estArc).filter((t) => distance(t.centre, centre) <= PRECISION)

function feuille(d: Segment, p: Point): Exercice['donnees'] {
  return { largeur: 420, hauteur: 297, points: [{ nom: 'P', position: p }], traits: [d] }
}

/** Droite passant par p, dans la direction de ab tournée de 90° ou non. */
function droiteParP(p: Point, d: Segment, perpendiculaire: boolean, demi: number): Segment {
  const k = demi / distance(d.a, d.b)
  const [x, y] = [(d.b.x - d.a.x) * k, (d.b.y - d.a.y) * k]
  const [vx, vy] = perpendiculaire ? [y, -x] : [x, y]
  return segment({ x: p.x - vx, y: p.y - vy }, { x: p.x + vx, y: p.y + vy })
}

/** Points construits sur une droite cherchée, autres que le point donné. */
export function pointsTrouves(traits: readonly Trait[], { p, cibles, donnes }: Recherche): Point[] {
  return toutesIntersections([...donnes, ...traits]).filter(
    (q) => distance(q, p) > TROP_PRES && cibles.some((c) => distanceDroite(q, c.a, c.b) <= PRECISION),
  )
}

/** Traits droits posés exactement sur la droite cherchée. */
export const droitesPlacees = (traits: readonly Trait[], cible: Segment): Segment[] =>
  traits
    .filter(estSegment)
    .filter((s) => distanceDroite(s.a, cible.a, cible.b) <= PRECISION && distanceDroite(s.b, cible.a, cible.b) <= PRECISION)

/** Droite juste que l'élève a tracée ou commencée, pour la correction de l'examen. */
export function cibleRetenue(traits: readonly Trait[], r: Recherche): Segment {
  return (
    r.cibles.find((c) => droitesPlacees(traits, c).length > 0) ??
    r.cibles.find((c) => pointsTrouves(traits, { ...r, cibles: [c] }).length > 0) ??
    r.cibles[0]!
  )
}

export function verifierDroite(traits: readonly Trait[], r: Recherche): Resultat {
  const { p, nomP, nom, cibles, demi } = r
  const segments = traits.filter(estSegment)
  if (segments.length === 0) return faux('Votre second point est juste, mais aucune droite n’est encore tracée.')

  /** Assez long, à partir du point donné, et du bon côté quand la droite en part. */
  const complet = (s: Segment, c: Segment) => {
    if (!demi) return estSurTrait(p, s) && distance(s.a, s.b) >= LONGUEUR_MIN
    const k = LONGUEUR_MIN / distance(c.a, c.b)
    const loin = { x: p.x + k * (c.b.x - c.a.x), y: p.y + k * (c.b.y - c.a.y) }
    // Le trait est à moins de PRECISION de la cible : on compare les positions le long de lui.
    return estSurTrait(p, s) && [s.a, s.b].some((q) => distance(q, p) >= LONGUEUR_MIN - PRECISION && distance(q, loin) < distance(q, p))
  }
  const exacts = cibles.flatMap((c) => droitesPlacees(traits, c).map((s) => ({ s, c })))
  if (exacts.some(({ s, c }) => s.crayon === 'fort' && complet(s, c))) return JUSTE
  if (exacts.some(({ s, c }) => complet(s, c))) {
    return faux('La droite est bien placée. Il reste à la repasser en trait fort : c’est le résultat, pas une construction.', surTraits(exacts.map(({ s }) => s)))
  }
  if (exacts.length > 0) {
    return faux(
      demi
        ? `La droite est bien placée, mais elle est trop courte, n’atteint pas ${nomP} ou part du mauvais côté. Prolongez-la.`
        : `La droite est bien placée, mais elle est trop courte ou n’atteint pas ${nomP}. Prolongez-la.`,
      [...surTraits(exacts.map(({ s }) => s)), ...surPoints([p])],
    )
  }

  const trouves = pointsTrouves(traits, r)
  const parP = segments.filter((s) => distanceDroite(p, s.a, s.b) <= PRECISION)
  const presque = segments.find((s) => distanceDroite(p, s.a, s.b) <= 5 && trouves.some((q) => distanceDroite(q, s.a, s.b) <= 5))
  if (presque) {
    return faux(
      `Cette droite passe tout près de ${nomP} et de votre second point, mais pas exactement dessus. A-t-elle été placée à l’œil ? Attendez le carré vert avant de cliquer.`,
      [...surTraits([presque]), ...surPoints([p, ...trouves])],
    )
  }
  if (parP.length > 0) {
    return faux(`Cette droite passe bien par ${nomP}, mais elle manque votre second point.`, [...surTraits(parP), ...surPoints(trouves)])
  }
  return faux(
    `Cette droite n’est pas ${nom}. Je ne reconnais pas la cause de l’erreur : par quels points construits doit-elle passer ?`,
    surTraits(segments),
  )
}

// --- Perpendiculaire en un point de la droite ---------------------------------------------

export function creerPerpendiculaire(d: Segment, p: Point): ExerciceDroite {
  const recherche: Recherche = { p, nomP: 'P', nom: 'la perpendiculaire cherchée', cibles: [droiteParP(p, d, true, 75)], donnes: [d] }
  const trouves = (traits: readonly Trait[]) => pointsTrouves(traits, recherche)
  const etapes: Etape[] = [
    {
      titre: 'Deux points repères',
      consigne: 'Marquez sur la droite deux points situés à la même distance de P, un de chaque côté.',
      verifier: (traits) => (trouves(traits).length > 0 ? JUSTE : verifierReperes(traits, d, p)),
      question: 'Quelle figure de centre P coupe la droite à la même distance des deux côtés ?',
      methode: 'Tracez un cercle de centre P, ou un arc de chaque côté avec le même rayon. Ses deux croisements avec la droite sont vos repères.',
    },
    {
      titre: 'Un point de la perpendiculaire',
      consigne: 'Construisez, hors de la droite, un point situé à la même distance des deux repères.',
      verifier: (traits) => (trouves(traits).length > 0 ? JUSTE : verifierSommet(traits, d, p)),
      question: 'Vos deux repères forment un segment dont P est le milieu. Quelle construction connaissez-vous déjà ?',
      methode:
        'Choisissez un rayon plus grand que la distance entre P et un repère, et gardez-le avec le cadenas. Tracez un arc depuis chaque repère : leur croisement est le point cherché.',
    },
    {
      titre: 'La perpendiculaire',
      consigne: 'Tracez en trait fort la perpendiculaire à la droite, à partir de P.',
      verifier: (traits) => verifierDroite(traits, recherche),
      question: 'Quels sont les deux points par lesquels elle doit passer ?',
      methode: 'Choisissez le trait fort et l’outil Droite. Cliquez P, puis votre croisement, en attendant à chaque fois le carré vert.',
    },
  ]
  return { donnees: feuille(d, p), etapes, recherche }
}

/** Couples de points construits sur la droite, symétriques par rapport à P. */
function reperes(traits: readonly Trait[], d: Segment, p: Point): [Point, Point][] {
  const sur = traits.flatMap((t) => intersections(t, d)).filter((q) => distance(q, p) > TROP_PRES)
  return sur.flatMap((m) => {
    const n = sur.find((q) => distance(q, { x: 2 * p.x - m.x, y: 2 * p.y - m.y }) <= PRECISION)
    return n ? [[m, n] as [Point, Point]] : []
  })
}

function verifierReperes(traits: readonly Trait[], d: Segment, p: Point): Resultat {
  if (reperes(traits, d, p).length > 0) return JUSTE
  const arcs = traits.filter(estArc)
  if (arcs.length === 0) return faux('Il n’y a encore aucun arc sur la feuille. Quel tracé garde une même distance autour de P ?')
  const deP = depuis(traits, p)
  if (deP.length === 0) {
    return faux('Vos arcs ne partent pas de P. Où placer le centre pour garder une même distance à P ?', surPoints(arcs.map((t) => t.centre)))
  }
  const coupent = deP.filter((t) => intersections(t, d).length > 0)
  if (coupent.length === 0) return faux('L’arc de centre P ne coupe pas la droite. Prolongez-le.', surTraits(deP))
  if (coupent.length > 1) {
    return faux('Vos deux arcs de centre P n’ont pas le même rayon : les repères ne sont pas à la même distance de P.', surTraits(coupent))
  }
  return faux('Vous avez un repère d’un côté de P. Et de l’autre côté ?', surTraits(coupent))
}

function verifierSommet(traits: readonly Trait[], d: Segment, p: Point): Resultat {
  return verifierEquidistance(traits, reperes(traits, d, p), {
    petit: 'Le rayon est trop petit : ces arcs ne peuvent pas se croiser en dehors de la droite. Comparez-le à la distance entre P et un repère.',
  })
}

/** Deux arcs de même rayon, un depuis chaque repère d'un couple. */
export function verifierEquidistance(
  traits: readonly Trait[],
  couples: readonly (readonly [Point, Point])[],
  messages: { petit: string; croises?: string },
): Resultat {
  const travail = couples.map(([m, n]) => ({ m, n, deM: depuis(traits, m), deN: depuis(traits, n) }))
  const entame = travail.find((c) => c.deM.length > 0 && c.deN.length > 0) ?? travail.find((c) => c.deM.length + c.deN.length > 0)
  if (!entame) {
    return faux('Vos repères sont en place. D’où faut-il tracer pour rester à égale distance des deux ?', surPoints([...(couples[0] ?? [])]))
  }
  const { m, n, deM, deN } = entame
  if (deM.length === 0 || deN.length === 0) {
    return faux('Vous avez tracé depuis un repère. Et depuis l’autre ?', surPoints([deM.length ? n : m]))
  }
  const paires = deM.flatMap((s) => deN.filter((t) => Math.abs(s.rayon - t.rayon) <= PRECISION).map((t) => [s, t] as const))
  if (paires.length === 0) {
    return faux('Les arcs tracés depuis vos deux repères n’ont pas le même rayon. L’avez-vous gardé avec le cadenas ?', surTraits([...deM, ...deN]))
  }
  if (paires.every(([s]) => s.rayon <= distance(m, n) / 2 + PRECISION)) return faux(messages.petit, surTraits(paires.flat()))
  const croisements = paires.flatMap(([s, t]) => intersections(s, t))
  if (messages.croises && croisements.length > 0) return faux(messages.croises, surPoints(croisements))
  return faux('Le rayon est bon, mais les arcs sont trop courts : ils ne se croisent pas encore. Prolongez-les.', surTraits(paires.flat()))
}

// --- Parallèle passant par un point ---------------------------------------------------------

export function creerParallele(d: Segment, p: Point): ExerciceDroite {
  const recherche: Recherche = { p, nomP: 'P', nom: 'la parallèle cherchée', cibles: [droiteParP(p, d, false, 110)], donnes: [d] }
  const trouves = (traits: readonly Trait[]) => pointsTrouves(traits, recherche)
  const etapes: Etape[] = [
    {
      titre: 'Un arc depuis P',
      consigne: 'Tracez un arc de centre P qui coupe la droite donnée. Il servira aussi à la fin : tracez-le large.',
      verifier: (traits) => (trouves(traits).length > 0 ? JUSTE : verifierArcDeP(traits, d, p)),
      question: 'Comment relier P à la droite par une distance que vous pourrez reporter ensuite ?',
      methode: 'Prenez l’outil Cercle, ou Arc, centre P. Choisissez un rayon nettement plus grand que la distance de P à la droite, puis gardez-le avec le cadenas.',
    },
    {
      titre: 'Un second point de la parallèle',
      consigne: 'Avec le même rayon, construisez un second point situé à la même hauteur que P au-dessus de la droite.',
      verifier: (traits) => (trouves(traits).length > 0 ? JUSTE : verifierSecondPoint(traits, d, p)),
      question: 'Quatre côtés égaux donnent un losange, et ses côtés opposés sont parallèles. Quels sont ses deux premiers sommets ?',
      methode:
        'Votre arc coupe la droite en un point : c’est le deuxième sommet du losange. De ce point, avec le même rayon, coupez la droite : troisième sommet. De là, toujours avec le même rayon, coupez le premier arc : c’est le point cherché.',
    },
    {
      titre: 'La parallèle',
      consigne: 'Tracez en trait fort la parallèle à la droite donnée, passant par P.',
      verifier: (traits) => verifierDroite(traits, recherche),
      question: 'Quels sont les deux points par lesquels elle doit passer ?',
      methode: 'Choisissez le trait fort et l’outil Droite. Cliquez P, puis votre croisement, en attendant à chaque fois le carré vert.',
    },
  ]
  return { donnees: feuille(d, p), etapes, recherche }
}

function verifierArcDeP(traits: readonly Trait[], d: Segment, p: Point): Resultat {
  const deP = depuis(traits, p)
  if (deP.some((t) => intersections(t, d).length > 0)) return JUSTE
  const arcs = traits.filter(estArc)
  if (arcs.length === 0) return faux('Il n’y a encore aucun arc sur la feuille. Quel point doit appartenir à la parallèle ?', surPoints([p]))
  if (deP.length === 0) return faux('Aucun arc n’a son centre en P.', surPoints(arcs.map((t) => t.centre)))
  if (deP.every((t) => t.rayon < distanceDroite(p, d.a, d.b))) {
    return faux('Le rayon est trop petit : même un cercle entier n’atteindrait pas la droite.', surTraits(deP))
  }
  return faux('L’arc de centre P ne coupe pas la droite. Prolongez-le jusqu’à elle.', surTraits(deP))
}

function verifierSecondPoint(traits: readonly Trait[], d: Segment, p: Point): Resultat {
  const deP = depuis(traits, p)
  const surD = traits.filter(estArc).filter((t) => distanceDroite(t.centre, d.a, d.b) <= PRECISION)
  const croisements = deP.flatMap((t) => intersections(t, d))
  if (surD.length === 0) {
    return faux('Continuez depuis l’endroit où votre arc coupe la droite. Que donne le même rayon à partir de là ?', surPoints(croisements))
  }
  if (!surD.some((t) => deP.some((s) => Math.abs(s.rayon - t.rayon) <= PRECISION))) {
    return faux('Le rayon a changé depuis l’arc tracé en P. Un losange a quatre côtés égaux : l’avez-vous gardé avec le cadenas ?', surTraits(surD))
  }
  const premiers = surD.filter((t) => croisements.some((q) => distance(q, t.centre) <= PRECISION))
  if (premiers.length === 0) {
    return faux('Cet arc ne part pas du croisement entre votre premier arc et la droite.', [...surPoints(croisements), ...surTraits(surD)])
  }
  const troisiemes = premiers.flatMap((t) => intersections(t, d))
  if (troisiemes.length === 0) return faux('Le deuxième arc ne coupe pas encore la droite. Prolongez-le jusqu’à elle.', surTraits(premiers))
  if (!surD.some((t) => troisiemes.some((q) => distance(q, t.centre) <= PRECISION))) {
    return faux('Vous avez trois sommets du losange. D’où tracer le dernier arc pour trouver le quatrième ?', surPoints(troisiemes))
  }
  return faux('Il manque le dernier croisement. Le dernier arc et celui de centre P sont-ils assez longs pour se couper ?', surTraits([...deP, ...surD]))
}

// --- Figures --------------------------------------------------------------------------------

/** Droite de longueur `l` centrée en c, et point P repéré le long de la droite et au-dessus d'elle. */
function figure(c: Point, l: number, angle: number, avance: number, hauteur: number): [Segment, Point] {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)]
  return [
    segment({ x: c.x - (l / 2) * ux, y: c.y - (l / 2) * uy }, { x: c.x + (l / 2) * ux, y: c.y + (l / 2) * uy }),
    { x: c.x + avance * ux + hauteur * uy, y: c.y + avance * uy - hauteur * ux },
  ]
}

/** Figure du premier essai, puis figures nouvelles (décision D25). */
export function figurePerpendiculaire(essai: number, hasard: () => number = Math.random): [Segment, Point] {
  if (essai === 0) return figure({ x: 210, y: 175 }, 260, -0.12, -15, 0)
  return figure({ x: 210, y: 150 + 25 * hasard() }, 260, (hasard() - 0.5) * 0.7, (hasard() - 0.5) * 80, 0)
}

export function figureParallele(essai: number, hasard: () => number = Math.random): [Segment, Point] {
  if (essai === 0) return figure({ x: 210, y: 200 }, 300, 0.08, -40, 70)
  return figure({ x: 210, y: 190 + 15 * hasard() }, 300, (hasard() - 0.5) * 0.4, -60 + 40 * hasard(), 55 + 25 * hasard())
}
