import { expect, test } from 'vitest'
import { controlerCotes, cotesVirole } from './LectureCotes'

const V = { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }
const lire = (d: string, e: string, h: string) =>
  controlerCotes(cotesVirole(V), { diametreExterieur: d, epaisseur: e, hauteur: h })

test('lecture des cotes', () => {
  expect(lire('205', '5', '150')).toBeNull()
  expect(lire('205', '', '150')).toMatch(/trois cotes/)
  expect(lire('150', '5', '205')).toMatch(/Ø extérieur : vous avez écrit la cote « Hauteur »/)
  expect(lire('195', '5', '150')).toMatch(/diamètre intérieur/)
  expect(lire('205', '4', '150')).toMatch(/Épaisseur : ce n’est pas/)
})

test('lecture de quatre cotes', () => {
  const cotes = [...cotesVirole(V).slice(0, 2), { cle: 'g', nom: 'Grande hauteur', valeur: 200 }, { cle: 'p', nom: 'Petite hauteur', valeur: 100 }]
  const saisies = { diametreExterieur: '205', epaisseur: '5', g: '200' }
  expect(controlerCotes(cotes, saisies)).toMatch(/quatre cotes/)
  expect(controlerCotes(cotes, { ...saisies, p: '200' })).toMatch(/Petite hauteur : vous avez écrit la cote « Grande hauteur »/)
  expect(controlerCotes(cotes, { ...saisies, p: '100' })).toBeNull()
})
