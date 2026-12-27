import { expect, test } from 'vitest'
import { controlerCotes } from './LectureCotes'

const V = { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }
const lire = (d: string, e: string, h: string) =>
  controlerCotes(V, { diametreExterieur: d, epaisseur: e, hauteur: h })

test('lecture des cotes', () => {
  expect(lire('205', '5', '150')).toBeNull()
  expect(lire('205', '', '150')).toMatch(/trois cotes/)
  expect(lire('150', '5', '205')).toMatch(/Ø extérieur : vous avez écrit la cote « Hauteur »/)
  expect(lire('195', '5', '150')).toMatch(/diamètre intérieur/)
  expect(lire('205', '4', '150')).toMatch(/Épaisseur : ce n’est pas/)
})
