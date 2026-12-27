import { describe, expect, test } from 'vitest'
import { intersections } from '../geometrie/intersections'
import { TOUR, cercle, distance, distanceDroite, segment } from '../geometrie/traits'
import { aLongueur, arcSuivi, centres, droiteEntiere, suivreAngle, traitFini, viser, viserDepuis, viserPerpendiculaire } from './croquis'

const P = (x: number, y: number) => ({ x, y })
const O = P(0, 0)

describe('visée', () => {
  const base = segment(P(-50, 0), P(200, 0))
  test('point construit, puis trait, puis libre', () => {
    expect(viser(P(1, 2), [O], [base], 5)).toEqual({ point: O, sorte: 'point' })
    expect(viser(P(40, 3), [O], [base], 5)).toEqual({ point: P(40, 0), sorte: 'trait' })
    expect(viser(P(40, 30), [O], [base], 5).sorte).toBe('libre')
  })
  test('le prolongement attend que le point ait été survolé', () => {
    const q = P(30, 10)
    expect(viserDepuis(O, P(91, 29), [], [O, q], [], 5).sorte).toBe('libre')
    const v = viserDepuis(O, P(91, 29), [q], [O, q], [], 5)
    expect(v).toMatchObject({ sorte: 'aligne', repere: q })
    expect(distanceDroite(v.point, O, q)).toBeLessThan(1e-9)
  })
  test('de l’autre côté du départ aussi', () => {
    const v = viserDepuis(O, P(-60, -21), [P(30, 10)], [O], [], 5)
    expect(v.sorte).toBe('aligne')
    expect(v.point.x).toBeLessThan(0)
  })
  test('le long d’un trait existant, et arrêt exact sur un croisement', () => {
    const v = viserDepuis(O, P(98, 2), [], [], [base, segment(P(100, -20), P(100, 20))], 5)
    expect(v.sorte).toBe('aligne')
    expect(distance(v.point, P(100, 0))).toBeLessThan(1e-9)
  })
  test('un trait voisin qui ne passe pas par le départ n’attire pas la direction', () =>
    expect(viserDepuis(P(0, 20), P(90, 22), [], [], [base], 5).sorte).toBe('libre'))
  test('équerre : toujours à angle droit, dans les deux sens', () => {
    const incline = segment(O, P(80, 30))
    for (const p of [P(-10, 70), P(30, -60)]) {
      const v = viserPerpendiculaire(P(40, 15), incline, p, [], [], 5)
      expect((v.point.x - 40) * 80 + (v.point.y - 15) * 30).toBeCloseTo(0, 6)
    }
    const arrete = viserPerpendiculaire(O, base, P(4, 52), [], [cercle(O, 50)], 5)
    expect(distance(arrete.point, P(0, 50))).toBeLessThan(1e-9)
  })
})

test('longueur imposée : exacte, et le bout devient un croisement', () => {
  const b = aLongueur(O, P(3, 4), 125.7)
  expect(distance(O, b)).toBeCloseTo(125.7, 9)
  const [t, marque] = traitFini(O, b, 'fort', true)
  expect(marque!.crayon).toBe('fin')
  expect(distance(intersections(t!, marque!)[0]!, b)).toBeLessThan(1e-6)
  expect(traitFini(O, b, 'fin', false)).toHaveLength(1)
})

test('arc suivi : raccourcit au retour, passe la coupure des angles, s’arrête au tour complet', () => {
  let parcouru = 0
  for (const a of [3.1, -3.1, -2.8]) parcouru = suivreAngle(3, parcouru, a)
  expect(parcouru).toBeCloseTo(TOUR - 5.8)
  parcouru = suivreAngle(3, parcouru, 3.1)
  expect(arcSuivi(O, 10, 3, parcouru, 'fin')!.etendue).toBeCloseTo(0.1)
  parcouru = 0
  for (let i = 1; i <= 40; i++) parcouru = suivreAngle(0, parcouru, i * 0.2)
  expect(arcSuivi(O, 10, 0, parcouru, 'fin')!.etendue).toBeCloseTo(TOUR)
  const recul = suivreAngle(0, 0, -0.5)
  expect(arcSuivi(O, 10, 0, recul, 'fin')).toMatchObject({ debut: expect.closeTo(TOUR - 0.5), etendue: expect.closeTo(0.5) })
  expect(arcSuivi(O, 10, 0, 0, 'fin')).toBeNull()
})

test('droite entière : va d’un bord à l’autre et passe exactement par les deux points', () => {
  for (const [a, b] of [[P(100, 100), P(150, 120)], [P(100, 100), P(100, 130)], [P(100, 100), P(60, 100)], [P(500, 100), P(600, 100)]] as const) {
    const d = droiteEntiere(a, b, 'fin', 420, 297)
    for (const q of [a, b]) expect(distanceDroite(q, d.a, d.b)).toBeLessThan(1e-9)
    expect(distance(d.a, d.b)).toBeGreaterThanOrEqual(distance(a, b))
    if (a.x < 420) for (const q of [d.a, d.b]) expect(Math.min(Math.abs(q.x), Math.abs(q.x - 420), Math.abs(q.y), Math.abs(q.y - 297))).toBeLessThan(1e-9)
  }
})
test('centres : un seul par cercle superposé, aucun pour les traits droits', () =>
  expect(centres([cercle(O, 5), cercle(O, 9), segment(O, P(1, 1)), cercle(P(3, 3), 2)])).toEqual([O, P(3, 3)]))
