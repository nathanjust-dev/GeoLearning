import { expect, test } from 'vitest'
import { boutProche, bouts, prolonger } from './prolonger'
import { arc, cercle, distance, distanceDroite, segment } from './traits'

const P = (x: number, y: number) => ({ x, y })
const s = segment(P(0, 0), P(30, 40), 'fort')

test('segment : l’autre bout et la direction ne bougent pas', () => {
  expect(boutProche(s, P(28, 40))).toBe('fin')
  const r = prolonger(s, 'fin', P(62, 78), [], 5)!
  if (r.type !== 'segment') throw new Error()
  expect(r).toMatchObject({ a: s.a, crayon: 'fort' })
  expect(distanceDroite(r.b, s.a, s.b)).toBeLessThan(1e-9)
  expect(distance(r.a, r.b)).toBeCloseTo((62 * 30 + 78 * 40) / 50)
  const d = prolonger(s, 'debut', P(-30, -40), [], 5)!
  expect(bouts(d)[0].x).toBeCloseTo(-30)
  expect(bouts(d)[1]).toEqual(s.b)
  expect(prolonger(s, 'fin', P(-30, -40), [], 5)).toBeNull()
})
test('arrêt exact sur un croisement proche, avant ou après la souris', () => {
  const mur = segment(P(60, 0), P(60, 200))
  for (const q of [P(58, 78), P(62, 82)]) expect(distance(bouts(prolonger(s, 'fin', q, [mur], 5)!)[1], P(60, 80))).toBeLessThan(1e-9)
})
test('arc : même centre, même rayon, bout opposé fixe', () => {
  const a = arc(P(0, 0), 10, 0, 1)
  expect(prolonger(a, 'fin', P(-20, 0), [], 1)).toMatchObject({ debut: 0, etendue: expect.closeTo(Math.PI) })
  const r = prolonger(a, 'debut', P(0, -20), [], 1)!
  expect(distance(bouts(r)[1], bouts(a)[1])).toBeLessThan(1e-9)
  expect(r).toMatchObject({ etendue: expect.closeTo(1 + Math.PI / 2) })
  expect(boutProche(cercle(P(0, 0), 5), P(5, 0))).toBeNull()
})
