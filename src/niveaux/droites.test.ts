import { describe, expect, test } from 'vitest'
import { intersections } from '../geometrie/intersections'
import { arc, cercle, distance, distanceDroite, segment, type Crayon, type Point, type Segment, type Trait } from '../geometrie/traits'
import { corrigerDroite } from './correction'
import { creerParallele, creerPerpendiculaire, figureParallele, figurePerpendiculaire, type ExerciceDroite } from './droites'
import { verifierExercice } from './types'

const angle = (o: Point, p: Point) => Math.atan2(p.y - o.y, p.x - o.x)
const petit = (o: Point, p: Point, r = distance(o, p)) => arc(o, r, angle(o, p) - 0.15, 0.3)
const attendre = (ex: ExerciceDroite, traits: Trait[], faites: number, message: RegExp) => {
  const r = verifierExercice(ex.etapes, traits)
  expect(r.erreur?.message).toMatch(message)
  expect(r.faites).toBe(faites)
}
const dedans = (p: Point) => p.x > 5 && p.x < 415 && p.y > 5 && p.y < 292

function perp(d: Segment, p: Point, r = 50, s = 80) {
  const c = cercle(p, r)
  const [m, n] = intersections(c, d) as [Point, Point]
  const [q, q2] = intersections(cercle(m, s), cercle(n, s)) as [Point, Point]
  return { c, m, n, q, q2 }
}
/** Losange, d'un côté ou de l'autre de P. */
function para(d: Segment, p: Point, r: number, cote: 0 | 1 = 0) {
  const c = cercle(p, r)
  const D = intersections(c, d)[cote]!
  const E = intersections(cercle(D, r), d).sort((x, y) => distance(y, p) - distance(x, p)).at(-1)!
  const Q = intersections(cercle(E, r), c).find((x) => distance(x, D) > 1)!
  return { c, D, E, Q }
}

describe('perpendiculaire', () => {
  const [d, p] = figurePerpendiculaire(0)
  const ex = creerPerpendiculaire(d, p)
  const { c, m, n, q } = perp(d, p)
  const droite = (crayon: Crayon = 'fort') => segment(p, q, crayon)

  test('méthode classique, étape par étape', () => {
    expect(verifierExercice(ex.etapes, [c]).faites).toBe(1)
    expect(verifierExercice(ex.etapes, [c, petit(m, q), petit(n, q)]).faites).toBe(2)
    expect(verifierExercice(ex.etapes, [c, petit(m, q), petit(n, q), droite()]).erreur).toBeNull()
  })
  test('deux petits arcs de même rayon suffisent pour les repères', () =>
    expect(verifierExercice(ex.etapes, [petit(p, m), petit(p, n)]).faites).toBe(1))
  test('méthode du bout de droite (deux fois 60°, puis bissection) : acceptée', () => {
    const r = 50
    const sur = (a: number): Point => ({ x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) })
    const a0 = angle(p, d.b)
    const [u1, u2] = [sur(a0 - Math.PI / 3), sur(a0 - (2 * Math.PI) / 3)]
    const t = [arc(p, r, a0 - 2.3, 2.4), petit(sur(a0), u1), petit(u1, u2)]
    const x = intersections(cercle(u1, r), cercle(u2, r)).find((s) => distance(s, p) > 1)!
    expect(verifierExercice(ex.etapes, [...t, petit(u1, x), petit(u2, x), segment(p, x, 'fort')]).erreur).toBeNull()
  })
  test('erreurs expliquées', () => {
    attendre(ex, [], 0, /aucun arc/)
    attendre(ex, [cercle(d.a, 40)], 0, /ne partent pas de P/)
    attendre(ex, [petit(p, m)], 0, /l’autre côté/)
    attendre(ex, [petit(p, m), petit(p, n, 60)], 0, /pas le même rayon/)
    attendre(ex, [petit(p, q)], 0, /ne coupe pas/)
    attendre(ex, [c], 1, /repères sont en place/)
    attendre(ex, [c, cercle(m, 80)], 1, /Et depuis l’autre/)
    attendre(ex, [c, cercle(m, 80), cercle(n, 85)], 1, /pas le même rayon/)
    attendre(ex, [c, cercle(m, 40), cercle(n, 40)], 1, /trop petit/)
    attendre(ex, [c, petit(m, p, 80), petit(n, p, 80)], 1, /trop courts/)
    const t = [c, cercle(m, 80), cercle(n, 80)]
    attendre(ex, t, 2, /aucune droite/)
    expect(verifierExercice(ex.etapes, [...t, droite('fin')]).faites).toBe(3)
    const k = (x: number): Point => ({ x: p.x + x * (q.x - p.x), y: p.y + x * (q.y - p.y) })
    attendre(ex, [...t, segment(k(0.5), k(1), 'fort')], 2, /n’atteint pas P/)
    attendre(ex, [...t, segment(p, { x: q.x + 1, y: q.y }, 'fort')], 2, /à l’œil/)
    attendre(ex, [...t, segment(p, { x: q.x + 40, y: q.y }, 'fort')], 2, /manque votre second point/)
    attendre(ex, [...t, segment(m, { x: m.x, y: m.y + 60 }, 'fort')], 2, /ne reconnais pas/)
  })
  test('200 figures au hasard : juste, dans la feuille', () => {
    for (let i = 1; i <= 200; i++) {
      const [d, p] = figurePerpendiculaire(i)
      const f = perp(d, p)
      const e = creerPerpendiculaire(d, p)
      expect(verifierExercice(e.etapes, [f.c, cercle(f.m, 80), cercle(f.n, 80), segment(f.q, f.q2, 'fort')]).faites).toBe(3)
      for (const x of [d.a, d.b, f.m, f.n, f.q, f.q2, e.recherche.cibles[0]!.a, e.recherche.cibles[0]!.b]) expect(dedans(x)).toBe(true)
      const { a, b } = e.recherche.cibles[0]!
      expect((b.x - a.x) * (d.b.x - d.a.x) + (b.y - a.y) * (d.b.y - d.a.y)).toBeCloseTo(0, 6)
    }
  })
})

describe('parallèle', () => {
  const [d, p] = figureParallele(0)
  const ex = creerParallele(d, p)
  const R = 95
  const { c, D, E, Q } = para(d, p, R)

  test('losange, étape par étape, des deux côtés de P', () => {
    for (const cote of [0, 1] as const) {
      const f = para(d, p, R, cote)
      const t: Trait[] = [f.c]
      expect(verifierExercice(ex.etapes, t).faites).toBe(1)
      t.push(petit(f.D, f.E))
      expect(verifierExercice(ex.etapes, t).faites).toBe(1)
      t.push(petit(f.E, f.Q))
      expect(verifierExercice(ex.etapes, t).faites).toBe(2)
      expect(verifierExercice(ex.etapes, [...t, segment(p, f.Q, 'fort')]).erreur).toBeNull()
    }
  })
  test('deux perpendiculaires successives : acceptées', () => {
    const [m, n] = intersections(cercle(p, 100), d) as [Point, Point]
    const [h] = intersections(cercle(m, 90), cercle(n, 90)).filter((x) => distance(x, p) > 1) as [Point]
    const v = segment({ x: 2 * p.x - h.x, y: 2 * p.y - h.y }, h)
    const [x, y] = intersections(cercle(p, 10), v) as [Point, Point]
    const [q, q2] = intersections(cercle(x, 60), cercle(y, 60)) as [Point, Point]
    const t = [cercle(p, 100), cercle(m, 90), cercle(n, 90), v, cercle(p, 10), cercle(x, 60), cercle(y, 60)]
    expect(verifierExercice(ex.etapes, [...t, segment(q, q2, 'fort')]).erreur).toBeNull()
  })
  test('erreurs expliquées', () => {
    attendre(ex, [], 0, /aucun arc/)
    attendre(ex, [cercle(d.a, 40)], 0, /centre en P/)
    attendre(ex, [cercle(p, 30)], 0, /trop petit/)
    attendre(ex, [petit(p, Q)], 0, /Prolongez-le/)
    attendre(ex, [c], 1, /Continuez/)
    attendre(ex, [c, cercle(D, 60)], 1, /rayon a changé/)
    attendre(ex, [c, cercle(d.a, R)], 1, /ne part pas du croisement/)
    attendre(ex, [c, petit(D, p)], 1, /ne coupe pas encore la droite/)
    attendre(ex, [c, petit(D, E)], 1, /trois sommets/)
    attendre(ex, [petit(p, D), petit(D, E), petit(E, Q)], 1, /dernier croisement/)
    const t = [c, petit(D, E), petit(E, Q)]
    expect(verifierExercice(ex.etapes, [...t, segment(p, Q)]).faites).toBe(3)
    attendre(ex, [...t, segment(p, { x: Q.x, y: Q.y + 1 }, 'fort')], 2, /à l’œil/)
  })
  test('200 figures au hasard : juste, dans la feuille', () => {
    for (let i = 1; i <= 200; i++) {
      const [d, p] = figureParallele(i)
      const f = para(d, p, 1.3 * distanceDroite(p, d.a, d.b))
      const e = creerParallele(d, p)
      expect(verifierExercice(e.etapes, [f.c, petit(f.D, f.E), petit(f.E, f.Q), segment(p, f.Q, 'fort')]).faites).toBe(3)
      for (const x of [d.a, d.b, p, f.D, f.E, f.Q, e.recherche.cibles[0]!.a, e.recherche.cibles[0]!.b]) expect(dedans(x)).toBe(true)
      expect(distanceDroite(e.recherche.cibles[0]!.a, d.a, d.b)).toBeCloseTo(distanceDroite(e.recherche.cibles[0]!.b, d.a, d.b), 9)
    }
  })
  test('bilan d’examen', () => {
    const e = (t: Trait[]) => corrigerDroite(t, ex).map((x) => x.etat)
    const t = [c, petit(D, E), petit(E, Q)]
    expect(e([...t, segment(p, Q, 'fort')])).toEqual(['juste', 'juste', 'juste'])
    expect(e([...t, segment(p, Q)])).toEqual(['juste', 'juste', 'juste'])
    expect(e([...t, segment(p, { x: p.x + 0.05 * (Q.x - p.x), y: p.y + 0.05 * (Q.y - p.y) })])).toEqual(['juste', 'juste', 'a-revoir'])
    expect(e(t)).toEqual(['juste', 'a-revoir', 'non-evalue'])
    expect(e([])).toEqual(['a-revoir', 'a-revoir', 'non-evalue'])
    expect(e([segment(p, Q, 'fort')])).toEqual(['a-revoir', 'juste', 'juste'])
  })
})
