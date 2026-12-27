import { expect, test } from 'vitest'
import { toutesIntersections } from '../geometrie/intersections'
import { courbe, distance, segment, suivreCourbe } from '../geometrie/traits'

const points = [
  { x: 0, y: 0 },
  { x: 10, y: 8 },
  { x: 30, y: 10 },
  { x: 45, y: 0 },
]

test('la courbe passe par chaque point cliqué', () => {
  const suite = suivreCourbe(courbe(points, 'fort'))
  for (const p of points) expect(Math.min(...suite.map((q) => distance(p, q)))).toBeLessThan(1e-9)
})

test('tracée dans l’autre sens, elle suit le même chemin', () => {
  const envers = suivreCourbe(courbe([...points].reverse(), 'fort'))
  for (const q of suivreCourbe(courbe(points, 'fort')))
    expect(Math.min(...envers.map((r) => distance(q, r)))).toBeLessThan(1)
})

test('une courbe ne crée aucun point construit : elle n’est exacte qu’aux points cliqués', () => {
  expect(toutesIntersections([courbe(points, 'fin'), segment({ x: 20, y: -5 }, { x: 20, y: 30 })])).toEqual([])
})
