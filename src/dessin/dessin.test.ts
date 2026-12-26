import { describe, expect, test } from 'vitest'
import { TOUR, distance, segment } from '../geometrie/traits'
import { accrocher, arcDeRotation, avanceSurRegle, commencerRotation, tourner } from './gestes'
import { chemin, tremblement } from './mainLevee'
import { ZOOM_MAX, toutVoir, versEcran, versFeuille, zoomer } from './vue'

const O = { x: 0, y: 0 }

describe('vue', () => {
  test('aller-retour entre la feuille et l’écran', () => {
    const vue = { zoom: 3.7, dx: 120, dy: -45 }
    expect(distance(versFeuille(vue, versEcran(vue, { x: 12, y: 34 })), { x: 12, y: 34 })).toBeLessThan(1e-9)
  })
  test('le zoom garde le point sous le curseur, même à la limite', () => {
    const curseur = { x: 300, y: 200 }
    const avant = { zoom: 2, dx: 10, dy: 20 }
    for (const facteur of [1.3, 0.5, 1000]) {
      const apres = zoomer(avant, curseur, facteur)
      expect(distance(versFeuille(avant, curseur), versFeuille(apres, curseur))).toBeLessThan(1e-9)
      expect(apres.zoom).toBeLessThanOrEqual(ZOOM_MAX)
    }
  })
  test('tout voir : les coins de la feuille sont à l’écran', () => {
    const vue = toutVoir({ largeur: 420, hauteur: 297 }, { largeur: 900, hauteur: 500 })
    const coin = versEcran(vue, { x: 420, y: 297 })
    expect(versEcran(vue, O).y).toBeGreaterThanOrEqual(0)
    expect(coin.x).toBeLessThanOrEqual(900)
    expect(coin.y).toBeLessThanOrEqual(500)
  })
})

describe('accrochage', () => {
  test('le point le plus proche, seulement s’il est assez près', () => {
    const points = [O, { x: 3, y: 0 }]
    expect(accrocher({ x: 2, y: 0 }, points, 5)).toBe(points[1])
    expect(accrocher({ x: 20, y: 0 }, points, 5)).toBeNull()
  })
  test('contre la règle, seuls les points alignés arrêtent le crayon', () => {
    const b = { x: 100, y: 0 }
    expect(avanceSurRegle({ x: 98, y: 9 }, O, b, [b], 5)).toBe(100)
    expect(avanceSurRegle({ x: 48, y: 0 }, O, b, [{ x: 50, y: 1 }], 5)).toBe(48)
    expect(avanceSurRegle({ x: -30, y: 4 }, O, b, [], 5)).toBe(-30)
  })
})

describe('rotation du compas', () => {
  const parcourir = (angles: number[]) =>
    angles.slice(1).reduce((r, a) => tourner(r, a), commencerRotation(angles[0]!))

  test('petit arc, même en passant par la coupure des angles', () => {
    const a = arcDeRotation(parcourir([3.0, 3.1, -3.1, -3.0]), O, 10, 'fin')!
    expect(a.debut).toBeCloseTo(3.0, 9)
    expect(a.etendue).toBeCloseTo(TOUR - 6, 9)
  })
  test('sens inverse : même arc', () => {
    const a = arcDeRotation(parcourir([1, 0.5, 0.2]), O, 10, 'fin')!
    expect([a.debut, a.etendue]).toEqual([expect.closeTo(0.2, 9), expect.closeTo(0.8, 9)])
  })
  test('revenir en arrière n’efface pas', () => {
    expect(arcDeRotation(parcourir([0, 1, 0.4]), O, 10, 'fin')!.etendue).toBeCloseTo(1, 9)
  })
  test('plus d’un tour : cercle entier', () => {
    const angles = Array.from({ length: 70 }, (_, i) => i * 0.1)
    expect(arcDeRotation(parcourir(angles), O, 10, 'fin')!.etendue).toBe(TOUR)
  })
  test('sans mouvement : aucun trait', () => {
    expect(arcDeRotation(commencerRotation(1), O, 10, 'fin')).toBeNull()
  })
})

describe('aspect tracé à la main', () => {
  test('le tremblement reste sous un pixel', () => {
    for (let s = -5000; s < 5000; s += 1.7) expect(Math.abs(tremblement(s, 12))).toBeLessThan(1)
  })
  test('le tracé affiché reste sous un pixel du trait exact, à tous les zooms', () => {
    for (const zoom of [0.2, 3, 40]) {
      const d = chemin(segment({ x: 10, y: 20 }, { x: 310, y: 20 }), zoom, 1)
      for (const point of d.slice(1).split('L')) {
        expect(Math.abs(Number(point.split(' ')[1]) - 20 * zoom)).toBeLessThan(1)
      }
    }
  })
})
