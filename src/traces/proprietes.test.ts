import { expect, it } from 'vitest'
import {
  distance,
  distanceDroite,
  longueurTrait,
  suivreCourbe,
  type Arc,
  type Courbe,
  type Point,
  type Segment,
  type Trait,
} from '../geometrie/traits'
import { FAMILLES } from './familles'
import { cap, type Plan } from './plan'
import { creerPlan } from './registre'

/**
 * Le résultat a-t-il la propriété demandée par l'énoncé ? Ces contrôles ignorent la façon dont il est
 * construit : ils ne lisent que les données et le tracé final.
 */
type Controle = (p: Plan, r: Trait[]) => void

const TOUS = FAMILLES.flatMap((f) => f.traces.map((t) => ({ t, base: f.base })))
const pt = (p: Plan, nom: string) => p.points.find((q) => q.nom === nom)!.position
const seg = (r: Trait[]) => r.filter((t): t is Segment => t.type === 'segment')
const arcs = (r: Trait[]) => r.filter((t): t is Arc => t.type === 'arc')
const donneArcs = (p: Plan) => p.donnes.filter((t): t is Arc => t.type === 'arc')
const egal = (a: number, b: number, e = 1e-5) => expect(Math.abs(a - b), `${a} au lieu de ${b}`).toBeLessThanOrEqual(e)
const long = (p: Plan, nom: string) => distance(pt(p, nom), pt(p, `${nom}′`))
const angle = (s: Point, a: Point, b: Point) => {
  const d = Math.abs(cap(s, a) - cap(s, b)) % 360
  return d > 180 ? 360 - d : d
}
const sommets = (r: Trait[]) => seg(r).map((s) => s.a)
const nombre = (p: Plan, motif: RegExp) => Number(motif.exec(p.precision)![1]!.replace(',', '.'))

/** Direction du côté tracé, mesurée depuis OX. */
const cote =
  (nom: string, vrais: number[], e = 1e-5): Controle =>
  (p, r) =>
    vrais.forEach((v, i) => {
      egal(distanceDroite(pt(p, nom), seg(r)[i]!.a, seg(r)[i]!.b), 0)
      egal(cap(seg(r)[i]!.a, seg(r)[i]!.b), v, e)
    })
const regulier =
  (n: number, etoile = false): Controle =>
  (p, r) => {
    const s = sommets(r)
    expect(s.length).toBe(etoile ? 2 * n : n)
    const c = { x: s.reduce((x, q) => x + q.x, 0) / s.length, y: s.reduce((y, q) => y + q.y, 0) / s.length }
    s.forEach((q, i) => {
      egal(distance(q, c), distance(s[etoile ? i % 2 : 0]!, c))
      egal(distance(q, s[(i + 1) % s.length]!), distance(s[0]!, s[1]!))
      egal(angle(c, q, s[(i + 1) % s.length]!), 360 / s.length)
    })
    void p
  }
/** Les arcs se suivent, se touchent, et leurs rayons sont alignés à chaque jonction : aucun angle. */
const lisse = (r: Trait[], ferme: boolean) => {
  const bout = (t: Arc, k: number) => ({
    x: t.centre.x + t.rayon * Math.cos(t.debut + k * t.etendue),
    y: t.centre.y + t.rayon * Math.sin(t.debut + k * t.etendue),
  })
  const a = arcs(r)
  let jonctions = 0
  a.forEach((t, i) =>
    a.slice(i + 1).forEach((u) => {
      for (const k of [0, 1])
        for (const l of [0, 1]) {
          const q = bout(t, k)
          if (distance(q, bout(u, l)) > 1e-5) continue
          jonctions++
          egal(distanceDroite(q, t.centre, u.centre), 0, 1e-4)
        }
    }),
  )
  expect(jonctions).toBe(ferme ? a.length : a.length - 1)
}
const touche = (a: Arc, c: Arc, interieur = false) =>
  egal(distance(a.centre, c.centre), interieur ? Math.abs(a.rayon - c.rayon) : a.rayon + c.rayon)
const triangle =
  (f: (p: Plan, s: [Point, Point, Point]) => void): Controle =>
  (p, r) =>
    f(p, sommets(r) as [Point, Point, Point])
const modele = (p: Plan, nom: string) => {
  const s = pt(p, nom)
  const [u, v] = p.donnes.filter((t): t is Segment => t.type === 'segment' && distance(t.a, s) < 1e-9).map((t) => t.b)
  return angle(s, u!, v!)
}
const surEllipse = (c: Point, a: number, b: number) => (q: Point) =>
  egal(((q.x - c.x) / a) ** 2 + ((q.y - c.y) / b) ** 2, 1, 1e-6)
const points = (r: Trait[]) => (r[0] as Courbe).points
/** La courbe tracée entre les points reste, elle aussi, près de la vraie courbe. */
const suit = (r: Trait[], ecart: (q: Point) => number, tolerance: number) =>
  suivreCourbe(r[0] as Courbe).forEach((q) => expect(Math.abs(ecart(q)), `${q.x} ${q.y}`).toBeLessThan(tolerance))
const commune =
  (croisee: boolean): Controle =>
  (p, r) => {
    const [c, d] = donneArcs(p) as [Arc, Arc]
    expect(seg(r).length).toBe(2)
    for (const s of seg(r)) {
      egal(distanceDroite(c.centre, s.a, s.b), c.rayon)
      egal(distanceDroite(d.centre, s.a, s.b), d.rayon)
      const cote = (q: Point) => Math.sign((s.b.x - s.a.x) * (q.y - s.a.y) - (s.b.y - s.a.y) * (q.x - s.a.x))
      expect(cote(c.centre) === cote(d.centre)).toBe(!croisee)
    }
  }
const brise =
  (f: (r: number, l: number) => boolean): Controle =>
  (p, r) => {
    const [a, b] = arcs(r) as [Arc, Arc]
    const l = distance(pt(p, 'A'), pt(p, 'B'))
    egal(a.rayon, b.rayon)
    for (const t of [a, b])
      egal(Math.min(...'AB'.split('').map((n) => Math.abs(distance(t.centre, pt(p, n)) - t.rayon))), 0)
    expect(f(a.rayon, l), `rayon ${a.rayon}, ouverture ${l}`).toBe(true)
  }

const CONTROLES: Record<string, Controle> = {
  'division-segment': (p, r) => {
    const [A, B] = [pt(p, 'A'), pt(p, 'B')]
    const n = nombre(p, /parties : (\d)/)
    expect(r.length).toBe(n - 1)
    seg(r).forEach((s, i) => egal((s.a.x + s.b.x) / 2, A.x + ((B.x - A.x) * (i + 1)) / n))
  },
  'division-cercle': (p, r) => {
    const O = pt(p, 'O')
    seg(r).forEach((s, i) => egal(((cap(O, s.a) - cap(O, pt(p, 'A')) + 720 - 30 * i + 1) % 360) - 1, 0, 1e-4))
    expect(r.length).toBe(12)
  },
  'report-cordes': (p, r) => {
    const R = donneArcs(p)[0]!.rayon
    egal(seg(r).at(-1)!.a.x - seg(r)[0]!.a.x, 24 * R * Math.sin(Math.PI / 12))
  },
  tangente: (p, r) => {
    egal(distanceDroite(pt(p, 'O'), seg(r)[0]!.a, seg(r)[0]!.b), donneArcs(p)[0]!.rayon)
    egal(distanceDroite(pt(p, 'T'), seg(r)[0]!.a, seg(r)[0]!.b), 0)
  },
  'centre-arc': (p, r) =>
    'ABC'.split('').forEach((n) => egal(distance(arcs(r)[0]!.centre, pt(p, n)), arcs(r)[0]!.rayon)),
  raccordement: (p, r) => {
    const [t] = arcs(r) as [Arc]
    egal(t.rayon, long(p, 'R'))
    for (const s of p.donnes.slice(1) as Segment[]) egal(distanceDroite(t.centre, s.a, s.b), t.rayon)
    egal((t.etendue * 180) / Math.PI, 90)
  },
  'angle-quelconque': (p, r) => cote('O', [nombre(p, /demandé : (\d+)/)], 0.06)(p, r),
  'angle-45': cote('O', [45]),
  'angle-30': cote('O', [30]),
  'angle-75': cote('O', [75]),
  'angle-135': cote('O', [135]),
  'trisection-droit': cote('S', [30, 60]),
  'somme-angles': (p, r) => cote('O', [modele(p, 'S') + modele(p, 'T')])(p, r),
  'triangle-3cotes': triangle((p, [A, B, C]) => {
    egal(distance(A, B), long(p, 'a'))
    egal(distance(A, C), long(p, 'b'))
    egal(distance(B, C), long(p, 'c'))
  }),
  'triangle-equilateral': regulier(3),
  'triangle-2cotes-angle': triangle((p, [A, B, C]) => {
    egal(distance(A, B), long(p, 'c'))
    egal(distance(A, C), long(p, 'b'))
    egal(angle(A, B, C), modele(p, 'S'))
  }),
  'triangle-cote-2angles': triangle((p, [A, B, C]) => {
    egal(angle(A, B, C), modele(p, 'S'))
    egal(angle(B, A, C), modele(p, 'T'))
  }),
  'triangle-isocele': triangle((p, [A, B, C]) => {
    egal(distance(A, C), distance(B, C))
    egal(distanceDroite(C, A, B), long(p, 'h'))
  }),
  'triangle-rectangle': triangle((p, [A, B, C]) => {
    egal(angle(C, A, B), 90)
    egal(distance(A, C), long(p, 'b'))
  }),
  'carre-cote': regulier(4),
  'carre-diagonale': regulier(4),
  losange: (p, r) => seg(r).forEach((s) => egal(longueurTrait(s), long(p, 'c'))),
  parallelogramme: (_, r) => {
    const [a, b, c, d] = seg(r) as [Segment, Segment, Segment, Segment]
    egal(cap(a.a, a.b), cap(c.b, c.a))
    egal(cap(b.a, b.b), cap(d.b, d.a))
  },
  'carre-aire': (p, r) => {
    regulier(4)(p, r)
    egal(longueurTrait(r[0]!) ** 2, distance(pt(p, 'A'), pt(p, 'B')) * distance(pt(p, 'B'), pt(p, 'C')), 1e-3)
  },
  'triangle-inscrit': regulier(3),
  'carre-inscrit': regulier(4),
  'carre-circonscrit': (p, r) => {
    regulier(4)(p, r)
    egal(longueurTrait(r[0]!), 2 * donneArcs(p)[0]!.rayon)
  },
  'pentagone-inscrit': regulier(5),
  'pentagone-cote': regulier(5),
  'hexagone-cote': regulier(6),
  'hexagone-circonscrit': (p, r) => {
    regulier(6)(p, r)
    seg(r).forEach((s) => egal(distanceDroite(pt(p, 'O'), s.a, s.b), donneArcs(p)[0]!.rayon))
  },
  'octogone-inscrit': regulier(8),
  'decagone-inscrit': regulier(10),
  'dodecagone-inscrit': regulier(12),
  'etoile-5': regulier(5, true),
  'etoile-6': regulier(6, true),
  'tangentes-point': (p, r) =>
    seg(r).forEach((s) => egal(distanceDroite(pt(p, 'O'), s.a, s.b), donneArcs(p)[0]!.rayon)),
  'tangentes-communes-ext': commune(false),
  'tangentes-communes-int': commune(true),
  'cercle-circonscrit': (p, r) =>
    'ABC'.split('').forEach((n) => egal(distance(arcs(r)[0]!.centre, pt(p, n)), arcs(r)[0]!.rayon)),
  'cercle-inscrit': (p, r) =>
    (p.donnes as Segment[]).forEach((s) => egal(distanceDroite(arcs(r)[0]!.centre, s.a, s.b), arcs(r)[0]!.rayon)),
  'milieu-arc': (p, r) => {
    const m = { x: (seg(r)[0]!.a.x + seg(r)[0]!.b.x) / 2, y: (seg(r)[0]!.a.y + seg(r)[0]!.b.y) / 2 }
    egal(distance(m, pt(p, 'A')), distance(m, pt(p, 'B')))
    egal(distance(m, donneArcs(p)[0]!.centre), donneArcs(p)[0]!.rayon)
  },
  'arc-capable': (p, r) => {
    const [t] = arcs(r) as [Arc]
    for (const k of [0.2, 0.5, 0.8]) {
      const q = {
        x: t.centre.x + t.rayon * Math.cos(t.debut + k * t.etendue),
        y: t.centre.y + t.rayon * Math.sin(t.debut + k * t.etendue),
      }
      egal(angle(q, pt(p, 'A'), pt(p, 'B')), modele(p, 'S'))
    }
  },
  'cercle-tangent': (p, r) => {
    const [t] = arcs(r) as [Arc]
    const d = p.donnes[0] as Segment
    egal(distanceDroite(t.centre, d.a, d.b), t.rayon)
    egal(distance(t.centre, pt(p, 'T')), t.rayon)
    egal(distance(t.centre, pt(p, 'Q')), t.rayon)
  },
  'raccord-angle': (p, r) => {
    const [t] = arcs(r) as [Arc]
    egal(t.rayon, nombre(p, /: (\d+)/))
    for (const s of p.donnes as Segment[]) egal(distanceDroite(t.centre, s.a, s.b), t.rayon)
    egal((t.etendue * 180) / Math.PI, 180 - modele(p, 'S'))
  },
  'raccord-droite-cercle': (p, r) => {
    const [t] = arcs(r) as [Arc]
    const d = p.donnes[1] as Segment
    egal(t.rayon, nombre(p, /: (\d+)/))
    egal(distanceDroite(t.centre, d.a, d.b), t.rayon)
    touche(t, donneArcs(p)[0]!)
    // Le congé est le petit arc, tourné vers le cercle et la droite.
    expect(t.etendue).toBeLessThan(Math.PI)
  },
  'raccord-cercles-ext': (p, r) => {
    donneArcs(p).forEach((c) => touche(arcs(r)[0]!, c))
    expect(arcs(r)[0]!.etendue).toBeLessThan(Math.PI)
  },
  'raccord-cercles-int': (p, r) => donneArcs(p).forEach((c) => touche(arcs(r)[0]!, c, true)),
  doucine: (p, r) => {
    lisse(r, false)
    const [a, b] = arcs(r) as [Arc, Arc]
    egal(a.centre.x, pt(p, 'A').x)
    egal(b.centre.x, pt(p, 'B').x)
    egal(a.rayon, b.rayon)
  },
  oblong: (_, r) => arcs(r).forEach((t) => egal((t.etendue * 180) / Math.PI, 180)),
  'plaque-arrondie': (p, r) => {
    expect(r.length).toBe(8)
    arcs(r).forEach((t) => {
      egal(t.rayon, nombre(p, /: (\d+)/))
      egal((t.etendue * 180) / Math.PI, 90)
      egal(
        (p.donnes as Segment[]).filter((s) => Math.abs(distanceDroite(t.centre, s.a, s.b) - t.rayon) < 1e-6).length,
        2,
      )
    })
  },
  'ellipse-cercles': (p, r) => {
    points(r).forEach(surEllipse(pt(p, 'C'), distance(pt(p, 'C'), pt(p, 'A')), distance(pt(p, 'C'), pt(p, 'B'))))
    expect(points(r).length).toBe(13)
    const [C, a, b] = [pt(p, 'C'), distance(pt(p, 'C'), pt(p, 'A')), distance(pt(p, 'C'), pt(p, 'B'))]
    suit(r, (q) => (Math.hypot((q.x - C.x) / a, (q.y - C.y) / b) - 1) * b, 0.6)
  },
  'ellipse-rectangle': (p, r) => {
    const [C, a, b] = [pt(p, 'C'), distance(pt(p, 'C'), pt(p, 'A')), distance(pt(p, 'C'), pt(p, 'B'))]
    points(r).forEach(surEllipse(C, a, b))
    expect(points(r).length).toBe(17)
    suit(r, (q) => (Math.hypot((q.x - C.x) / a, (q.y - C.y) / b) - 1) * b, 0.2)
    // L'ellipse touche les quatre côtés du rectangle, sans en sortir.
    const cotesDonnes = p.donnes.flatMap((t) => (t.type === 'segment' ? [t.a, t.b] : []))
    egal(Math.max(...cotesDonnes.map((q) => q.x - C.x)), a)
    egal(Math.max(...cotesDonnes.map((q) => q.y - C.y)), b)
  },
  'ellipse-foyers': (p, r) => {
    points(r).forEach((q) =>
      egal(distance(q, pt(p, 'F')) + distance(q, pt(p, 'F′')), distance(pt(p, 'A'), pt(p, 'A′'))),
    )
    expect(points(r).length).toBe(13)
    suit(r, (q) => (distance(q, pt(p, 'F')) + distance(q, pt(p, 'F′')) - distance(pt(p, 'A'), pt(p, 'A′'))) / 2, 0.6)
  },
  'ellipse-arcs': (p, r) => {
    lisse(r, true)
    const [C, A, B] = [pt(p, 'C'), pt(p, 'A'), pt(p, 'B')]
    const [a, b] = [distance(C, A), distance(C, B)]
    // L'ovale passe par les bouts des axes et reste à moins de 3 mm de la vraie ellipse.
    arcs(r).forEach((t) =>
      Array.from({ length: 21 }, (_, i) => t.debut + (i / 20) * t.etendue).forEach((x) => {
        const q = { x: t.centre.x + t.rayon * Math.cos(x) - C.x, y: t.centre.y + t.rayon * Math.sin(x) - C.y }
        expect(Math.abs(Math.hypot(q.x / a, q.y / b) - 1) * b).toBeLessThan(3)
      }),
    )
  },
  'ovale-longueur': (_, r) => lisse(r, true),
  'ovale-largeur': (_, r) => lisse(r, true),
  ove: (_, r) => lisse(r, true),
  'anse-panier': (_, r) => lisse(r, false),
  'ogive-equilaterale': brise((r, l) => Math.abs(r - l) < 1e-6),
  'ogive-lancette': brise((r, l) => r > l),
  'ogive-surbaissee': brise((r, l) => r < l && r > l / 2),
  'arc-segmentaire': (p, r) => {
    const [t] = arcs(r) as [Arc]
    egal(distance(t.centre, pt(p, 'A')), t.rayon)
    egal(distance(t.centre, pt(p, 'B')), t.rayon)
    egal(t.rayon * (1 - Math.cos(t.etendue / 2)), long(p, 'f'))
  },
  'arc-surhausse': (p, r) => {
    egal(arcs(r)[0]!.rayon, distance(pt(p, 'A'), pt(p, 'B')) / 2)
    seg(r).forEach((s) => egal(longueurTrait(s), long(p, 'k')))
  },
  accolade: (p, r) => {
    const a = arcs(r)
    expect(a.length).toBe(4)
    a.forEach((t) => egal(t.rayon, distance(pt(p, 'A'), pt(p, 'B')) / 2))
    touche(a[0]!, a[1]!)
    touche(a[2]!, a[3]!)
  },
  parabole: (p, r) => {
    points(r).forEach((q) => egal(distance(q, pt(p, 'F')), q.x - pt(p, 'D').x))
    suit(r, (q) => distance(q, pt(p, 'F')) - (q.x - pt(p, 'D').x), 0.6)
  },
  hyperbole: (p, r) => {
    const ecart = (q: Point) => distance(q, pt(p, 'F')) - distance(q, pt(p, 'F′')) - distance(pt(p, 'A'), pt(p, 'A′'))
    points(r).forEach((q) => egal(ecart(q), 0))
    suit(r, (q) => ecart(q) / 2, 0.6)
  },
  'spirale-archimede': (p, r) => {
    const e = nombre(p, /: (\d+)/)
    points(r).forEach((q, i) => {
      egal(distance(q, pt(p, 'O')), e * i)
      if (i > 0) egal((cap(pt(p, 'O'), q) + 720 - 45 * i + 1) % 360, 1)
    })
  },
  'fraction-segment': (p, r) => {
    const f = /(\d)\/(\d)/.exec(p.precision)!
    egal((seg(r)[0]!.a.x - pt(p, 'A').x) / distance(pt(p, 'A'), pt(p, 'B')), Number(f[1]) / Number(f[2]))
  },
  'division-proportionnelle': (p, r) =>
    seg(r).forEach((s, i) =>
      egal(
        (s.a.x - pt(p, 'A').x) / distance(pt(p, 'A'), pt(p, 'B')),
        distance(pt(p, 'A'), pt(p, 'DE'[i]!)) / distance(pt(p, 'A'), pt(p, 'C')),
      ),
    ),
  'quatrieme-proportionnelle': (p, r) => egal(longueurTrait(r[0]!) * long(p, 'a'), long(p, 'b') * long(p, 'c'), 1e-3),
  'moyenne-proportionnelle': (p, r) =>
    egal(longueurTrait(r[0]!) ** 2, distance(pt(p, 'A'), pt(p, 'B')) * distance(pt(p, 'B'), pt(p, 'C')), 1e-3),
  'section-or': (p, r) =>
    egal((seg(r)[0]!.a.x - pt(p, 'A').x) / distance(pt(p, 'A'), pt(p, 'B')), (Math.sqrt(5) - 1) / 2),
}

it('chaque tracé a son contrôle', () => {
  expect(TOUS.map(({ t }) => t.id).filter((id) => !(id in CONTROLES))).toEqual([])
})

it.each(TOUS)('$t.id : le résultat a la propriété demandée', ({ t, base }) => {
  for (let essai = 0; essai < 60; essai++) {
    const p = creerPlan(t, base, essai)
    CONTROLES[t.id]!(p, p.resultat)
  }
})
