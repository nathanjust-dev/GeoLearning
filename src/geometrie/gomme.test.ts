import { describe, expect, test } from 'vitest'
import { ajouterTrait, estDejaTrace } from './fusion'
import { gommer } from './gomme'
import { TOUR, arc, cercle, distance, estSurTrait, longueurTrait, segment, type Trait } from './traits'

const total = (traits: readonly Trait[]) => traits.reduce((s, t) => s + longueurTrait(t), 0)

describe('gomme', () => {
  const s = segment({ x: 0, y: 0 }, { x: 100, y: 0 })

  test('au milieu d’un segment : deux morceaux', () => {
    const r = gommer([s], { x: 50, y: 0 }, 5)
    expect(r).toHaveLength(2)
    expect(total(r)).toBeCloseTo(90, 9)
  })
  test('au bout : un seul morceau raccourci', () => {
    const r = gommer([s], { x: 100, y: 3 }, 5)
    expect(r).toHaveLength(1)
    expect(total(r)).toBeCloseTo(96, 9)
  })
  test('à côté : le dessin est inchangé', () => {
    const dessin = [s, cercle({ x: 0, y: 0 }, 20), arc({ x: 0, y: 0 }, 30, 0, 1)]
    expect(gommer(dessin, { x: 50, y: 6 }, 5)).toBe(dessin)
    expect(gommer(dessin, { x: 110, y: 0 }, 5)).toBe(dessin)
    expect(gommer(dessin, { x: -30, y: 2 }, 5)).toBe(dessin)
  })
  test('trait plus petit que la gomme : il disparaît', () => {
    expect(gommer([segment({ x: 1, y: 0 }, { x: 2, y: 0 })], { x: 0, y: 0 }, 5)).toEqual([])
    expect(gommer([cercle({ x: 1, y: 0 }, 2)], { x: 0, y: 0 }, 5)).toEqual([])
    expect(gommer([arc({ x: 0, y: 0 }, 50, 0, 0.02)], { x: 50, y: 0 }, 5)).toEqual([])
  })
  test('cercle entier : il s’ouvre', () => {
    const r = gommer([cercle({ x: 0, y: 0 }, 50)], { x: 50, y: 0 }, 5)
    expect(r).toHaveLength(1)
    expect(total(r)).toBeCloseTo(50 * (TOUR - 4 * Math.asin(0.05)), 9)
  })
  test('rien ne reste sous la gomme, rien d’autre ne disparaît', () => {
    for (let i = 0; i < 400; i++) {
      const t = arc({ x: 3, y: -7 }, 40, i * 0.37, 0.3 + ((i * 0.61) % 6))
      const direction = i * 1.13
      const gomme = { x: 3 + 42 * Math.cos(direction), y: -7 + 42 * Math.sin(direction) }
      const restants = gommer([t], gomme, 6)
      for (let k = 0; k < 200; k++) {
        const angle = t.debut + (t.etendue * (k + 0.5)) / 200
        const q = { x: 3 + 40 * Math.cos(angle), y: -7 + 40 * Math.sin(angle) }
        const d = distance(q, gomme)
        if (Math.abs(d - 6) < 1e-3) continue
        expect(restants.some((r) => estSurTrait(q, r))).toBe(d > 6)
      }
    }
  })
  test('retracer la partie gommée redonne le trait entier', () => {
    const r = ajouterTrait(gommer([s], { x: 50, y: 0 }, 5), segment({ x: 40, y: 0 }, { x: 60, y: 0 }))
    expect(r).toHaveLength(1)
    expect(total(r)).toBeCloseTo(100, 9)
  })
})

test('repasser sur un trait existant est reconnu', () => {
  const s = segment({ x: 0, y: 0 }, { x: 100, y: 0 })
  expect(estDejaTrace([s], segment({ x: 10, y: 0 }, { x: 30, y: 0 }))).toBe(true)
  expect(estDejaTrace([s], segment({ x: 10, y: 0 }, { x: 130, y: 0 }))).toBe(false)
  expect(estDejaTrace([s], segment({ x: 10, y: 0 }, { x: 30, y: 0 }, 'fort'))).toBe(false)
})
