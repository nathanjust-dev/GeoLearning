import { describe, expect, test } from 'vitest'
import { calculer, controler, ecrireNombre, lireNombre } from './calcul'
import { diametreMoyen, erreursDiametre, erreursLongueur, longueurDeveloppee } from './virole'

test('lecture des nombres', () => {
  expect(lireNombre(' 628,3 ')).toBe(628.3)
  expect(lireNombre('1 570.8 mm')).toBe(1570.8)
  for (const t of ['', 'abc', '1,2,3', '-5', '12,', '1e3']) expect(lireNombre(t)).toBeNull()
  expect(ecrireNombre(1570.79633, 4)).toBe('1570,7963')
})

describe('calculatrice', () => {
  test.each([
    ['π × 200', Math.PI * 200],
    ['205 − 5', 200],
    ['π×(205−5)', Math.PI * 200],
    ['2π', 2 * Math.PI],
    ['2+3×4', 14],
    ['100÷4÷5', 5],
    ['10-3-2', 5],
    ['-3+5', 2],
    ['3,5*2', 7],
    ['pi/2', Math.PI / 2],
  ])('%s', (expression, attendu) => expect(calculer(expression)).toBeCloseTo(attendu, 12))
  test.each(['', '2+', '(2', '2)', '1÷0', '3..2', 'abc', '×2', '()'])('« %s » est refusé', (e) =>
    expect(calculer(e)).toBeNull(),
  )
})

describe('virole Ø 205, épaisseur 5', () => {
  const v = { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }
  const longueur = (saisie: string) => controler(saisie, longueurDeveloppee(v), erreursLongueur(v))
  const message = (saisie: string) => {
    const r = longueur(saisie)
    return r.juste ? 'juste' : r.message
  }

  test('valeurs exactes', () => {
    expect(diametreMoyen(v)).toBe(200)
    expect(longueurDeveloppee(v)).toBeCloseTo(628.3185, 4)
  })
  test('le dixième suffit, plus précis est accepté', () => {
    for (const s of ['628,3', '628.32', '628,3185']) expect(longueur(s)).toEqual({ juste: true })
  })
  test('le calcul peut être écrit à la place du résultat', () => {
    for (const s of ['π × 200', 'π×(205−5)', '2 × 314,159']) expect(longueur(s)).toEqual({ juste: true })
    expect(message('π × 205')).toMatch(/diamètre extérieur/)
    expect(message('π ×')).toMatch(/calcul complet/)
  })
  test('arrondi au millimètre ou π = 3,14 : refusé avec explication', () => {
    expect(message('628')).toMatch(/dixième/)
    expect(message('628,4')).toMatch(/dixième/)
  })
  test('erreurs connues', () => {
    expect(message('644,0')).toMatch(/diamètre extérieur/)
    expect(message('612,6')).toMatch(/diamètre intérieur/)
    expect(message('659,7')).toMatch(/ajouté/)
    expect(message('314,2')).toMatch(/rayon/)
    expect(message('200')).toMatch(/multiplier par π/)
    expect(message('500')).toMatch(/ne reconnais pas/)
    expect(message('')).toMatch(/nombre/)
  })
  test('diamètre moyen', () => {
    const d = (s: string) => controler(s, diametreMoyen(v), erreursDiametre(v))
    expect(d('200')).toEqual({ juste: true })
    expect(d('195')).toMatchObject({ message: expect.stringMatching(/intérieur/) })
    expect(d('210')).toMatchObject({ message: expect.stringMatching(/ajouté/) })
    expect(d('205')).toMatchObject({ message: expect.stringMatching(/extérieur/) })
  })
})
