import { describe, expect, test } from 'vitest'
import { arc, cercle, distance, distanceDroite, segment } from '../geometrie/traits'
import { intersections } from '../geometrie/intersections'
import {
  accrocher,
  alignerSurTrait,
  perpendiculaire,
  petitTrait,
  pointSurRegle,
} from './gestes'
import { chemin } from './TraitCrayon'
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
  test('alignement exact sur un trait droit, pas au-delà de ses bouts', () => {
    const s = segment(O, { x: 300, y: 100 })
    const q = alignerSurTrait({ x: 149, y: 52 }, [s, cercle(O, 150)], 5)!
    expect(distanceDroite(q, s.a, s.b)).toBeLessThan(1e-9)
    expect(alignerSurTrait({ x: 149, y: 70 }, [s], 5)).toBeNull()
    expect(alignerSurTrait({ x: 303, y: 101 }, [s], 5)).toBeNull()
  })
})

describe('tracé affiché', () => {
  const nombres = (d: string) => d.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number)

  test('un segment va exactement d’un bout à l’autre', () => {
    expect(chemin(segment({ x: 10, y: 20 }, { x: 310, y: 45 }), 2)).toBe('M20 40L620 90')
  })
  test('un arc commence et finit au bon endroit', () => {
    const d = nombres(chemin(arc({ x: 0, y: 0 }, 10, 0, Math.PI / 2), 3))
    expect(d.slice(0, 2)).toEqual([30, 0])
    expect(d.at(-2)).toBeCloseTo(0, 9)
    expect(d.at(-1)).toBeCloseTo(30, 9)
  })
  test('un cercle entier se referme exactement', () => {
    const d = nombres(chemin(cercle({ x: 5, y: 5 }, 10), 3))
    expect(d.slice(-2)).toEqual(d.slice(0, 2))
  })
})

describe('équerre et repère', () => {
  const [a, b] = [{ x: 0, y: 0 }, { x: 30, y: 40 }]
  test('la perpendiculaire est exacte et passe par le point visé', () => {
    const vise = { x: 70, y: 10 }
    const [pied, haut] = perpendiculaire(a, b, vise)
    expect((haut.x - pied.x) * (b.x - a.x) + (haut.y - pied.y) * (b.y - a.y)).toBeCloseTo(0, 9)
    expect(distanceDroite(vise, pied, haut)).toBeLessThan(1e-9)
    expect(distanceDroite(pied, a, b)).toBeLessThan(1e-9)
  })
  test('le repère croise la droite exactement à la longueur demandée', () => {
    const longueur = 200 * Math.PI
    const q = pointSurRegle(longueur, a, b)
    const droite = segment(a, pointSurRegle(700, a, b))
    const [croisement] = intersections(petitTrait(q, a, b, 6, 'fin'), droite)
    expect(distance(croisement!, a)).toBeCloseTo(longueur, 9)
  })
})
