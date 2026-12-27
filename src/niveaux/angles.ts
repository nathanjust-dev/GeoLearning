import { intersections } from '../geometrie/intersections'
import { distance, segment, type Point, type Segment, type Trait } from '../geometrie/traits'
import {
  JUSTE,
  TROP_PRES,
  cibleRetenue,
  depuis,
  estArc,
  faux,
  pointsTrouves,
  surPoints,
  surTraits,
  verifierDroite,
  verifierEquidistance,
  type ExerciceDroite,
  type Recherche,
} from './droites'
import { PRECISION } from './mediatrice'
import type { Etape, Resultat } from './types'

/** Niveaux « bissectrice », « report d'angle » et « angle de 60° » (sources : docs/sources.md). */

const FEUILLE = { largeur: 420, hauteur: 297 }
const DEGRE = Math.PI / 180

/** Demi-droite issue de `o`. Un angle positif monte, à l'inverse de l'axe y de la feuille. */
const rayon = (o: Point, angle: number, longueur: number): Segment =>
  segment(o, { x: o.x + longueur * Math.cos(angle), y: o.y - longueur * Math.sin(angle) })
const directionDe = ({ a, b }: Segment) => Math.atan2(a.y - b.y, b.x - a.x)

const egaux = (x: number, y: number) => Math.abs(x - y) <= PRECISION
/** Points construits sur un côté, hors du sommet. */
const surCote = (traits: readonly Trait[], cote: Segment) =>
  traits.flatMap((t) => intersections(t, cote)).filter((q) => distance(q, cote.a) > TROP_PRES)
/** Points des deux côtés situés à la même distance du sommet. */
const couples = (traits: readonly Trait[], c1: Segment, c2: Segment): [Point, Point][] =>
  surCote(traits, c1).flatMap((m) =>
    surCote(traits, c2)
      .filter((n) => egaux(distance(m, c1.a), distance(n, c2.a)))
      .map((n): [Point, Point] => [m, n]),
  )

const DROITE = 'Prenez l’outil Droite ou Segment. Cliquez'

/** Dernière étape, commune aux trois niveaux. */
const derniere = (titre: string, consigne: string, recherche: Recherche): Etape => ({
  titre,
  consigne,
  verifier: (traits) => verifierDroite(traits, recherche),
  question: 'Quels sont les deux points par lesquels elle doit passer ?',
  methode: `${DROITE} ${recherche.nomP}, puis votre croisement, en attendant à chaque fois le carré vert.`,
})

/** Le même arc doit couper les deux côtés de l'angle de sommet S. */
function verifierArcDuSommet(traits: readonly Trait[], c1: Segment, c2: Segment): Resultat {
  if (couples(traits, c1, c2).length > 0) return JUSTE
  const s = c1.a
  const arcs = traits.filter(estArc)
  if (arcs.length === 0) return faux('Il n’y a encore aucun arc sur la feuille. Quel tracé garde une même distance autour de S ?')
  const deS = depuis(traits, s)
  if (deS.length === 0) {
    return faux('Vos arcs ne partent pas de S. Où placer le centre pour garder une même distance au sommet ?', surPoints(arcs.map((t) => t.centre)))
  }
  if (deS.every((t) => t.rayon > Math.min(distance(c1.a, c1.b), distance(c2.a, c2.b)))) {
    return faux('Le rayon est trop grand : l’arc passe au-delà du bout d’un côté.', surTraits(deS))
  }
  const [k1, k2] = [c1, c2].map((c) => deS.filter((t) => intersections(t, c).length > 0)) as [Trait[], Trait[]]
  if (k1.length > 0 && k2.length > 0) {
    return faux('Vos deux arcs de centre S n’ont pas le même rayon : les repères ne sont pas à la même distance de S.', surTraits([...k1, ...k2]))
  }
  if (k1.length + k2.length > 0) return faux('Votre arc coupe un seul côté de l’angle. Et l’autre ?', surTraits([...k1, ...k2]))
  return faux('L’arc de centre S ne coupe pas les côtés de l’angle. Prolongez-le.', surTraits(deS))
}

// --- Bissectrice ----------------------------------------------------------------------------

export function creerBissectrice(c1: Segment, c2: Segment): ExerciceDroite {
  const s = c1.a
  const recherche: Recherche = {
    p: s,
    nomP: 'S',
    nom: 'la bissectrice',
    cibles: [rayon(s, (directionDe(c1) + directionDe(c2)) / 2, 150)],
    demi: true,
    donnes: [c1, c2],
  }
  const trouve = (traits: readonly Trait[]) => pointsTrouves(traits, recherche).length > 0
  return {
    donnees: { ...FEUILLE, points: [{ nom: 'S', position: s }], traits: [c1, c2] },
    recherche,
    resultat: (traits) => [cibleRetenue(traits, recherche)],
    etapes: [
      {
        titre: 'Un repère sur chaque côté',
        consigne: 'Marquez sur les deux côtés de l’angle deux points situés à la même distance du sommet S.',
        verifier: (traits) => (trouve(traits) ? JUSTE : verifierArcDuSommet(traits, c1, c2)),
        question: 'Quelle figure de centre S coupe les deux côtés à la même distance ?',
        methode: 'Tracez un arc de centre S qui traverse les deux côtés. Ses deux croisements sont vos repères.',
      },
      {
        titre: 'Un point de la bissectrice',
        consigne: 'Construisez, dans l’ouverture de l’angle, un point situé à la même distance des deux repères.',
        verifier: (traits) =>
          trouve(traits)
            ? JUSTE
            : verifierEquidistance(traits, couples(traits, c1, c2), {
                petit: 'Le rayon est trop petit : ces arcs ne peuvent pas se croiser. Il doit dépasser la moitié de l’écart entre vos deux repères.',
                croises: 'Ces arcs se croisent en S, que vous aviez déjà. Prolongez-les vers l’ouverture de l’angle, ou changez de rayon.',
              }),
        question: 'Vos deux repères forment un segment. Où sont les points situés à égale distance de ses deux bouts ?',
        methode: 'Depuis chaque repère, tracez un arc vers l’intérieur de l’angle, en gardant le même rayon avec le cadenas. Leur croisement est le point cherché.',
      },
      derniere('La bissectrice', 'Tracez la bissectrice, à partir du sommet S.', recherche),
    ],
  }
}

// --- Report d'angle ---------------------------------------------------------------------------

export function creerReport(c1: Segment, c2: Segment, base: Segment): ExerciceDroite {
  const [s, t] = [c1.a, base.a]
  const ouverture = directionDe(c2) - directionDe(c1)
  const recherche: Recherche = {
    p: t,
    nomP: 'T',
    nom: 'le second côté de l’angle reporté',
    cibles: [ouverture, -ouverture].map((o) => rayon(t, directionDe(base) + o, 110)),
    demi: true,
    donnes: [c1, c2, base],
  }
  const trouve = (traits: readonly Trait[]) => pointsTrouves(traits, recherche).length > 0
  /** Repères de même rayon : un sur chaque côté du modèle, un sur la demi-droite partant de T. */
  const montages = (traits: readonly Trait[]) =>
    couples(traits, c1, c2).flatMap(([m, n]) =>
      depuis(traits, t)
        .filter((a) => egaux(a.rayon, distance(m, s)))
        .flatMap((a) => intersections(a, base).map((u) => ({ m, n, u, arc: a }))),
    )

  function verifierArcs(traits: readonly Trait[]): Resultat {
    if (montages(traits).length > 0) return JUSTE
    const modele = verifierArcDuSommet(traits, c1, c2)
    if (!modele.juste) return modele
    const deT = depuis(traits, t)
    if (deT.length === 0) return faux('Le modèle est prêt. Tracez maintenant le même arc depuis T.', surPoints([t]))
    const memes = deT.filter((a) => couples(traits, c1, c2).some(([m]) => egaux(a.rayon, distance(m, s))))
    if (memes.length === 0) return faux('L’arc de centre T n’a pas le même rayon que celui de centre S. L’avez-vous gardé avec le cadenas ?', surTraits(deT))
    return faux('L’arc de centre T ne coupe pas la demi-droite. Prolongez-le jusqu’à elle.', surTraits(memes))
  }

  function verifierEcart(traits: readonly Trait[]): Resultat {
    const m = montages(traits)
    const deU = m.map((x) => ({ ...x, arcs: depuis(traits, x.u) })).filter((x) => x.arcs.length > 0)
    if (deU.length === 0) {
      return faux('Quel écart faut-il prendre sur le modèle, et depuis quel point le reporter ?', surPoints(m.slice(0, 1).flatMap((x) => [x.m, x.n, x.u])))
    }
    const bons = deU.flatMap((x) => x.arcs.filter((a) => egaux(a.rayon, distance(x.m, x.n))))
    if (bons.length === 0) {
      return faux(
        'Le rayon de cet arc n’est pas l’écart entre les deux repères du modèle. Prenez-le de croisement à croisement, puis gardez-le avec le cadenas.',
        [...surTraits(deU.flatMap((x) => x.arcs)), ...surPoints(deU.slice(0, 1).flatMap((x) => [x.m, x.n]))],
      )
    }
    return faux('L’écart est bon, mais cet arc ne coupe pas encore celui de centre T. Prolongez l’un des deux.', surTraits([...bons, ...deU.map((x) => x.arc)]))
  }

  return {
    donnees: {
      ...FEUILLE,
      points: [
        { nom: 'S', position: s },
        { nom: 'T', position: t },
      ],
      traits: [c1, c2, base],
    },
    recherche,
    resultat: (traits) => [cibleRetenue(traits, recherche)],
    etapes: [
      {
        titre: 'Le même arc en S et en T',
        consigne: 'Tracez un arc de centre S qui coupe les deux côtés de l’angle, puis le même arc depuis T. Celui de T doit être large.',
        verifier: (traits) => (trouve(traits) ? JUSTE : verifierArcs(traits)),
        question: 'Comment refaire en T la même figure qu’en S, sans rapporteur ?',
        methode: 'Tracez un arc de centre S qui coupe les deux côtés. Gardez ce rayon avec le cadenas, puis tracez un grand arc de centre T qui coupe la demi-droite.',
      },
      {
        titre: 'L’ouverture de l’angle',
        consigne: 'Reportez sur l’arc de centre T l’écart entre les deux repères du modèle.',
        verifier: (traits) => (trouve(traits) ? JUSTE : verifierEcart(traits)),
        question: 'Sur deux arcs de même rayon, qu’est-ce qui rend deux ouvertures égales ?',
        methode:
          'Avec l’outil Écartement, cliquez les deux croisements du modèle, puis gardez cet écart avec le cadenas. Tracez un arc centré sur le croisement de l’arc de T avec la demi-droite : il coupe l’arc de T au point cherché.',
      },
      derniere('Le second côté', 'Tracez le second côté de l’angle, à partir de T.', recherche),
    ],
  }
}

// --- Angle de 60° -----------------------------------------------------------------------------

export function creerSoixante(base: Segment): ExerciceDroite {
  const o = base.a
  const recherche: Recherche = {
    p: o,
    nomP: 'O',
    nom: 'le second côté de l’angle de 60°',
    cibles: [60, -60].map((d) => rayon(o, directionDe(base) + d * DEGRE, 110)),
    demi: true,
    donnes: [base],
  }
  const trouve = (traits: readonly Trait[]) => pointsTrouves(traits, recherche).length > 0

  function verifierArcDeO(traits: readonly Trait[]): Resultat {
    if (depuis(traits, o).some((t) => intersections(t, base).length > 0)) return JUSTE
    const arcs = traits.filter(estArc)
    if (arcs.length === 0) return faux('Il n’y a encore aucun arc sur la feuille. Quel point sera le sommet de l’angle ?', surPoints([o]))
    const deO = depuis(traits, o)
    if (deO.length === 0) return faux('Aucun arc n’a son centre en O.', surPoints(arcs.map((t) => t.centre)))
    if (deO.every((t) => t.rayon > distance(base.a, base.b))) {
      return faux('Le rayon est trop grand : l’arc passe au-delà du bout de la demi-droite.', surTraits(deO))
    }
    return faux('L’arc de centre O ne coupe pas la demi-droite. Prolongez-le jusqu’à elle.', surTraits(deO))
  }

  function verifierTriangle(traits: readonly Trait[]): Resultat {
    const croisements = depuis(traits, o).flatMap((t) => intersections(t, base).map((q) => ({ q, arc: t })))
    const suite = croisements.map((c) => ({ ...c, arcs: depuis(traits, c.q) })).filter((c) => c.arcs.length > 0)
    if (suite.length === 0) {
      return faux('Continuez depuis le croisement de votre arc avec la demi-droite. Que donne le même rayon à partir de là ?', surPoints(croisements.map((c) => c.q)))
    }
    const bons = suite.flatMap((c) => c.arcs.filter((t) => egaux(t.rayon, c.arc.rayon)).map((t) => [t, c.arc]))
    if (bons.length === 0) {
      return faux('Le rayon a changé. Un triangle équilatéral a trois côtés égaux : l’avez-vous gardé avec le cadenas ?', surTraits(suite.flatMap((c) => c.arcs)))
    }
    return faux('Le rayon est bon, mais les deux arcs ne se croisent pas encore. Prolongez-les.', surTraits(bons.flat()))
  }

  return {
    donnees: { ...FEUILLE, points: [{ nom: 'O', position: o }], traits: [base] },
    recherche,
    resultat: (traits) => [cibleRetenue(traits, recherche)],
    etapes: [
      {
        titre: 'Un arc depuis O',
        consigne: 'Tracez un arc de centre O qui coupe la demi-droite. Tracez-le large : il servira encore.',
        verifier: (traits) => (trouve(traits) ? JUSTE : verifierArcDeO(traits)),
        question: 'Quelle figure à trois côtés égaux a tous ses angles à 60° ?',
        methode: 'Prenez l’outil Arc ou Cercle, centre O, avec un rayon plus court que la demi-droite. Gardez ce rayon avec le cadenas.',
      },
      {
        titre: 'Le troisième sommet',
        consigne: 'Avec le même rayon, construisez le troisième sommet d’un triangle équilatéral.',
        verifier: (traits) => (trouve(traits) ? JUSTE : verifierTriangle(traits)),
        question: 'Vous avez deux sommets du triangle. À quelle distance de chacun se trouve le troisième ?',
        methode: 'Cliquez comme centre le croisement de l’arc avec la demi-droite. Avec le même rayon, coupez le premier arc : c’est le troisième sommet.',
      },
      derniere('L’angle de 60°', 'Tracez le second côté de l’angle, à partir de O.', recherche),
    ],
  }
}

// --- Figures ----------------------------------------------------------------------------------

/** Figure du premier essai, puis figures nouvelles (décision D25). */
const entre = (min: number, max: number, hasard: () => number) => min + (max - min) * hasard()

export function figureBissectrice(essai: number, hasard: () => number = Math.random): [Segment, Segment] {
  const s = { x: 110, y: 225 }
  const [d, o] = essai === 0 ? [4, 62] : [entre(-8, 20, hasard), entre(40, 85, hasard)]
  return [rayon(s, d * DEGRE, 180), rayon(s, (d + o) * DEGRE, 160)]
}

export function figureReport(essai: number, hasard: () => number = Math.random): [Segment, Segment, Segment] {
  const s = { x: 45, y: 215 }
  const [d, o, b] = essai === 0 ? [5, 48, -6] : [entre(-5, 15, hasard), entre(35, 75, hasard), entre(-12, 12, hasard)]
  return [rayon(s, d * DEGRE, 125), rayon(s, (d + o) * DEGRE, 125), rayon({ x: 250, y: 160 }, b * DEGRE, 135)]
}

export function figureSoixante(essai: number, hasard: () => number = Math.random): [Segment] {
  return [rayon({ x: 130, y: 165 }, (essai === 0 ? 5 : entre(-15, 15, hasard)) * DEGRE, 180)]
}
