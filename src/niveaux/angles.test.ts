import { describe, expect, test } from 'vitest'
import { intersections } from '../geometrie/intersections'
import { arc, cercle, distance, segment, type Crayon, type Point, type Segment, type Trait } from '../geometrie/traits'
import { creerBissectrice, creerReport, creerSoixante, figureBissectrice, figureReport, figureSoixante } from './angles'
import { corrigerDroite } from './correction'
import { cibleRetenue, type ExerciceDroite } from './droites'
import { verifierExercice } from './types'

const direction = (o: Point, p: Point) => Math.atan2(p.y - o.y, p.x - o.x)
const petit = (o: Point, p: Point, r = distance(o, p)) => arc(o, r, direction(o, p) - 0.15, 0.3)
const coupe = (a: Trait, b: Trait) => intersections(a, b)[0]!
/** Angle non orienté, en degrés. */
const ouverture = (o: Point, a: Point, b: Point) => {
  const e = Math.abs(direction(o, a) - direction(o, b)) % (2 * Math.PI)
  return (Math.min(e, 2 * Math.PI - e) * 180) / Math.PI
}
const attendre = (ex: ExerciceDroite, traits: Trait[], faites: number, message: RegExp) => {
  const r = verifierExercice(ex.etapes, traits)
  expect(r.erreur?.message).toMatch(message)
  expect(r.faites).toBe(faites)
}
const juste = (ex: ExerciceDroite, traits: Trait[]) => expect(verifierExercice(ex.etapes, traits)).toEqual({ faites: 3, erreur: null })
const dedans = (p: Point) => expect(p.x > 5 && p.x < 415 && p.y > 5 && p.y < 292).toBe(true)
const vers = (o: Point, q: Point, k: number): Point => ({ x: o.x + k * (q.x - o.x), y: o.y + k * (q.y - o.y) })
const etats = (t: Trait[], ex: ExerciceDroite) => corrigerDroite(t, ex).map((c) => c.etat)

describe('bissectrice', () => {
  const monter = (c1: Segment, c2: Segment, r = 90, s = 70) => {
    const a = cercle(c1.a, r)
    const [m, n] = [coupe(a, c1), coupe(a, c2)]
    const [q, q2] = intersections(cercle(m, s), cercle(n, s)).sort((x, y) => distance(y, c1.a) - distance(x, c1.a)) as [Point, Point]
    return { a, m, n, q, q2 }
  }
  const [c1, c2] = figureBissectrice(0)
  const S = c1.a
  const ex = creerBissectrice(c1, c2)
  const { a, m, n, q, q2 } = monter(c1, c2)
  const base = [a, petit(m, q), petit(n, q)]

  test('méthode classique, étape par étape', () => {
    expect(verifierExercice(ex.etapes, [a]).faites).toBe(1)
    expect(verifierExercice(ex.etapes, base).faites).toBe(2)
    juste(ex, [...base, segment(S, q, 'fort')])
  })
  test('autres tracés justes : deux petits arcs, droite prolongée, croisement côté sommet', () => {
    juste(ex, [petit(S, m), petit(S, n), petit(m, q), petit(n, q), segment(vers(S, q, -1), vers(S, q, 2), 'fort')])
    juste(ex, [a, petit(m, q2), petit(n, q2), segment(S, vers(S, q2, 3), 'fort')])
  })
  test('erreurs expliquées', () => {
    attendre(ex, [], 0, /aucun arc/)
    attendre(ex, [cercle(c1.b, 40)], 0, /ne partent pas de S/)
    attendre(ex, [cercle(S, 200)], 0, /trop grand/)
    attendre(ex, [petit(S, m)], 0, /un seul côté/)
    attendre(ex, [petit(S, m), petit(S, n, 80)], 0, /pas le même rayon/)
    attendre(ex, [petit(S, q)], 0, /ne coupe pas/)
    attendre(ex, [a], 1, /repères sont en place/)
    attendre(ex, [a, cercle(m, 70)], 1, /Et depuis l’autre/)
    attendre(ex, [a, cercle(m, 70), cercle(n, 75)], 1, /pas le même rayon/)
    attendre(ex, [a, cercle(m, 30), cercle(n, 30)], 1, /trop petit/)
    attendre(ex, [a, petit(m, c1.b, 70), petit(n, c2.b, 70)], 1, /trop courts/)
    attendre(ex, [a, petit(m, S), petit(n, S)], 1, /se croisent en S/)
    attendre(ex, base, 2, /aucune droite/)
    attendre(ex, [...base, segment(S, q)], 2, /trait fort/)
    attendre(ex, [...base, segment(S, vers(S, q, -1), 'fort')], 2, /mauvais côté/)
    attendre(ex, [...base, segment(vers(S, q, 0.5), q, 'fort')], 2, /n’atteint pas S/)
    attendre(ex, [...base, segment(S, { x: q.x + 1, y: q.y }, 'fort')], 2, /à l’œil/)
    attendre(ex, [...base, segment(S, { x: q.x + 40, y: q.y }, 'fort')], 2, /manque votre second point/)
  })
  test('200 figures au hasard : angle partagé en deux, dans la feuille', () => {
    for (let i = 1; i <= 200; i++) {
      const [c1, c2] = figureBissectrice(i)
      const f = monter(c1, c2)
      const e = creerBissectrice(c1, c2)
      juste(e, [f.a, petit(f.m, f.q), petit(f.n, f.q), segment(c1.a, f.q, 'fort')])
      const c = e.recherche.cibles[0]!
      expect(ouverture(c.a, c.b, c1.b)).toBeCloseTo(ouverture(c.a, c1.b, c2.b) / 2, 8)
      expect(ouverture(c.a, c.b, c2.b)).toBeCloseTo(ouverture(c.a, c1.b, c2.b) / 2, 8)
      for (const p of [c1.b, c2.b, c.b, f.q]) dedans(p)
    }
  })
  test('bilan d’examen', () => {
    expect(etats([...base, segment(S, q, 'fort')], ex)).toEqual(['juste', 'juste', 'juste'])
    expect(etats([...base, segment(S, q)], ex)).toEqual(['juste', 'juste', 'a-revoir'])
    expect(etats([], ex)).toEqual(['a-revoir', 'a-revoir', 'non-evalue'])
  })
})

describe('report d’angle', () => {
  const monter = (c1: Segment, c2: Segment, b: Segment, sens: 0 | 1 = 0, r = 80) => {
    const [aS, aT] = [cercle(c1.a, r), cercle(b.a, r)]
    const [m, n, u] = [coupe(aS, c1), coupe(aS, c2), coupe(aT, b)]
    const e = distance(m, n)
    const q = intersections(cercle(u, e), aT).sort((x, y) => (sens ? y.y - x.y : x.y - y.y))[0]!
    return { aS, aT, m, n, u, e, q }
  }
  const [c1, c2, b] = figureReport(0)
  const [S, T] = [c1.a, b.a]
  const ex = creerReport(c1, c2, b)
  const { aS, aT, m, n, u, e, q } = monter(c1, c2, b)
  const fait = (crayon: Crayon) => [aS, aT, petit(u, q), segment(T, q, crayon)]

  test('méthode classique, étape par étape, des deux côtés', () => {
    expect(verifierExercice(ex.etapes, [aS, aT]).faites).toBe(1)
    expect(verifierExercice(ex.etapes, [aS, aT, petit(u, q)]).faites).toBe(2)
    juste(ex, fait('fort'))
    const bas = monter(c1, c2, b, 1).q
    const t = [aS, aT, petit(u, bas), segment(T, bas, 'fort')]
    juste(ex, t)
    // La correction se superpose au côté choisi par l'élève.
    expect(cibleRetenue(t, ex.recherche).b.y).toBeGreaterThan(b.b.y)
    expect(cibleRetenue(fait('fort'), ex.recherche).b.y).toBeLessThan(b.b.y)
  })
  test('erreurs expliquées', () => {
    attendre(ex, [], 0, /aucun arc/)
    attendre(ex, [aT], 0, /ne partent pas de S/)
    attendre(ex, [aS], 0, /même arc depuis T/)
    attendre(ex, [aS, cercle(T, 70)], 0, /pas le même rayon/)
    attendre(ex, [aS, petit(T, q)], 0, /ne coupe pas la demi-droite/)
    attendre(ex, [aS, aT], 1, /Quel écart/)
    attendre(ex, [aS, aT, cercle(u, e + 3)], 1, /n’est pas l’écart/)
    attendre(ex, [aS, aT, petit(u, T, e)], 1, /ne coupe pas encore/)
    attendre(ex, fait('fin'), 2, /trait fort/)
    attendre(ex, [aS, aT, petit(u, q), segment(T, { x: q.x + 1, y: q.y }, 'fort')], 2, /à l’œil/)
  })
  test('200 figures au hasard : angles égaux, dans la feuille', () => {
    for (let i = 1; i <= 200; i++) {
      const [c1, c2, b] = figureReport(i)
      const x = creerReport(c1, c2, b)
      for (const sens of [0, 1] as const) {
        const f = monter(c1, c2, b, sens)
        juste(x, [f.aS, petit(b.a, f.u), petit(b.a, f.q), petit(f.u, f.q), segment(b.a, f.q, 'fort')])
        dedans(f.q)
      }
      for (const c of x.recherche.cibles) {
        expect(ouverture(c.a, c.b, b.b)).toBeCloseTo(ouverture(c1.a, c1.b, c2.b), 8)
        dedans(c.b)
      }
      for (const p of [c1.b, c2.b, b.b]) dedans(p)
    }
  })
  test('n et m : le modèle est bien lu', () => expect(distance(S, m)).toBeCloseTo(distance(S, n)))
})

describe('angle de 60°', () => {
  const monter = (d: Segment, sens: 0 | 1 = 0, r = 90) => {
    const a = cercle(d.a, r)
    const m = coupe(a, d)
    const q = intersections(cercle(m, r), a).sort((x, y) => (sens ? y.y - x.y : x.y - y.y))[0]!
    return { a, m, q }
  }
  const [d] = figureSoixante(0)
  const O = d.a
  const ex = creerSoixante(d)
  const { a, m, q } = monter(d)

  test('triangle équilatéral, étape par étape', () => {
    expect(verifierExercice(ex.etapes, [a]).faites).toBe(1)
    expect(verifierExercice(ex.etapes, [a, petit(m, q)]).faites).toBe(2)
    juste(ex, [a, petit(m, q), segment(O, q, 'fort')])
  })
  test('erreurs expliquées', () => {
    attendre(ex, [], 0, /aucun arc/)
    attendre(ex, [cercle(d.b, 50)], 0, /centre en O/)
    attendre(ex, [cercle(O, 185)], 0, /trop grand/)
    attendre(ex, [petit(O, q)], 0, /ne coupe pas/)
    attendre(ex, [a], 1, /Continuez/)
    attendre(ex, [a, cercle(m, 80)], 1, /rayon a changé/)
    attendre(ex, [petit(O, m), petit(m, q)], 1, /ne se croisent pas encore/)
    attendre(ex, [a, petit(m, q), segment(O, q)], 2, /trait fort/)
  })
  test('200 figures au hasard : 60° exactement, des deux côtés', () => {
    for (let i = 1; i <= 200; i++) {
      const [d] = figureSoixante(i)
      const x = creerSoixante(d)
      for (const sens of [0, 1] as const) {
        const f = monter(d, sens)
        juste(x, [f.a, petit(f.m, f.q), segment(d.a, f.q, 'fort')])
        expect(ouverture(d.a, d.b, f.q)).toBeCloseTo(60, 8)
        dedans(f.q)
      }
      for (const c of [...x.recherche.cibles, d]) dedans(c.b)
    }
  })
})
