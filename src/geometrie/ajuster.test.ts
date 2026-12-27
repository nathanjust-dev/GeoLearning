import { describe, expect, test } from 'vitest'
import { ajuster } from './ajuster'
import { TOUR, arc, cercle, longueurTrait, segment, type Trait } from './traits'

const P = (x: number, y: number) => ({ x, y })
const total = (r: { retire: Trait; reste: Trait[] }) => [r.retire, ...r.reste].reduce((s, t) => s + longueurTrait(t), 0)

describe('ajuster', () => {
  const s = segment(P(0, 0), P(100, 0))
  const v = (x: number) => segment(P(x, -10), P(x, 10))
  test('segment : retire la partie entre les deux croisements voisins', () => {
    const r = ajuster(s, P(50, 1), [v(20), v(70), v(90)])
    expect(r.retire).toEqual(segment(P(20, 0), P(70, 0)))
    expect(r.reste).toEqual([segment(P(0, 0), P(20, 0)), segment(P(70, 0), P(100, 0))])
  })
  test('segment : retire le bout qui dépasse, même visé un peu au-delà', () => {
    const r = ajuster(s, P(104, 0), [v(70)])
    expect(r.retire).toEqual(segment(P(70, 0), P(100, 0)))
    expect(r.reste).toEqual([segment(P(0, 0), P(70, 0))])
  })
  test('sans croisement : tout le trait', () => {
    expect(ajuster(s, P(5, 0), [])).toEqual({ retire: s, reste: [] })
    const c = cercle(P(0, 0), 10)
    expect(ajuster(c, P(10, 0), [])).toEqual({ retire: c, reste: [] })
  })
  test('cercle coupé par une droite : un des deux arcs, y compris par l’angle zéro', () => {
    const c = cercle(P(0, 0), 10)
    const d = segment(P(0, -20), P(0, 20))
    for (const [x, attendu] of [[10, 3 * Math.PI / 2], [-10, Math.PI / 2]] as const) {
      const r = ajuster(c, P(x, 0), [d])
      expect(longueurTrait(r.retire)).toBeCloseTo(10 * Math.PI)
      expect(total(r)).toBeCloseTo(10 * TOUR)
      expect(r.retire.type === 'arc' && r.retire.debut).toBeCloseTo(attendu)
    }
  })
  test('arc : bouts et milieu', () => {
    const a = arc(P(0, 0), 10, 0, Math.PI)
    const d = segment(P(0, -20), P(0, 20))
    expect(ajuster(a, P(10, 1), [d]).reste).toHaveLength(1)
    expect(ajuster(a, P(9, -2), [d]).retire).toMatchObject({ debut: 0 })
    expect(ajuster(a, P(-9, -2), [d]).retire).toMatchObject({ debut: expect.closeTo(Math.PI / 2) })
    expect(total(ajuster(a, P(0, 10), [segment(P(-20, 5), P(20, 5))]))).toBeCloseTo(10 * Math.PI)
  })
})
