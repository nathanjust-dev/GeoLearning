import { describe, expect, test } from 'vitest'
import { ajouterTrait, fusionner } from './fusion'
import { intersections, toutesIntersections } from './intersections'
import {
  TOUR,
  arc,
  cercle,
  distance,
  distanceDroite,
  estSurTrait,
  segment,
  type Arc,
  type Point,
  type Segment,
} from './traits'

const p = (x: number, y: number): Point => ({ x, y })
const degres = (d: number) => (d * Math.PI) / 180

function attendrePoints(obtenus: Point[], attendus: Point[]) {
  expect(obtenus).toHaveLength(attendus.length)
  for (const a of attendus) expect(Math.min(...obtenus.map((o) => distance(o, a)))).toBeLessThan(1e-6)
}

/** Tirage reproductible, pour que les tests donnent toujours le même résultat. */
function hasard(graine: number) {
  return (min: number, max: number) => {
    graine = (graine * 1664525 + 1013904223) % 4294967296
    return min + (graine / 4294967296) * (max - min)
  }
}

describe('traits impossibles', () => {
  test('longueur, rayon ou étendue nuls sont refusés', () => {
    expect(() => segment(p(1, 1), p(1, 1))).toThrow(RangeError)
    expect(() => cercle(p(0, 0), 0)).toThrow(RangeError)
    expect(() => arc(p(0, 0), 5, 0, 0)).toThrow(RangeError)
    expect(() => cercle(p(0, 0), NaN)).toThrow(RangeError)
  })
})

describe('intersections de deux droites', () => {
  test('deux diagonales se coupent au centre', () => {
    attendrePoints(intersections(segment(p(0, 0), p(10, 10)), segment(p(0, 10), p(10, 0))), [p(5, 5)])
  })
  test('trop courtes pour se croiser : aucun point', () => {
    expect(intersections(segment(p(0, 0), p(4, 4)), segment(p(0, 10), p(10, 0)))).toEqual([])
  })
  test('un trait arrêté exactement sur un autre le touche', () => {
    attendrePoints(intersections(segment(p(0, 0), p(10, 0)), segment(p(3, 0), p(3, 8))), [p(3, 0)])
  })
  test('parallèles ou superposées : aucun point', () => {
    const base = segment(p(0, 0), p(10, 0))
    expect(intersections(base, segment(p(0, 1), p(10, 1)))).toEqual([])
    expect(intersections(base, segment(p(5, 0), p(15, 0)))).toEqual([])
  })
})

describe('intersections droite et cercle', () => {
  const c = cercle(p(0, 0), 5)
  test('sécante : deux points', () => {
    attendrePoints(intersections(segment(p(-10, 3), p(10, 3)), c), [p(-4, 3), p(4, 3)])
  })
  test('trait qui s’arrête dans le cercle : un seul point', () => {
    attendrePoints(intersections(c, segment(p(0, 3), p(10, 3))), [p(4, 3)])
  })
  test('tangente : un seul point de contact', () => {
    attendrePoints(intersections(segment(p(-10, 5), p(10, 5)), c), [p(0, 5)])
  })
  test('tangente oblique : un seul point malgré les arrondis', () => {
    for (let d = 0; d < 360; d += 7) {
      const [cos, sin] = [Math.cos(degres(d)), Math.sin(degres(d))]
      const contact = p(1200 + 250 * cos, 800 + 250 * sin)
      const tangente = segment(
        p(contact.x - 300 * sin, contact.y + 300 * cos),
        p(contact.x + 300 * sin, contact.y - 300 * cos),
      )
      attendrePoints(intersections(tangente, cercle(p(1200, 800), 250)), [contact])
    }
  })
  test('droite passant à 0,01 mm du cercle : aucun point', () => {
    expect(intersections(segment(p(-10, 5.01), p(10, 5.01)), c)).toEqual([])
  })
  test('hors de la partie tracée de l’arc : aucun point', () => {
    const droite = segment(p(-10, 3), p(10, 3))
    attendrePoints(intersections(droite, arc(p(0, 0), 5, 0, degres(90))), [p(4, 3)])
    expect(intersections(droite, arc(p(0, 0), 5, degres(180), degres(180)))).toEqual([])
  })
})

describe('intersections de deux cercles', () => {
  test('sécants : deux points', () => {
    attendrePoints(intersections(cercle(p(0, 0), 5), cercle(p(6, 0), 5)), [p(3, 4), p(3, -4)])
  })
  test('tangents à l’extérieur et à l’intérieur : un point', () => {
    attendrePoints(intersections(cercle(p(0, 0), 5), cercle(p(8, 0), 3)), [p(5, 0)])
    attendrePoints(intersections(cercle(p(0, 0), 5), cercle(p(2, 0), 3)), [p(5, 0)])
    attendrePoints(intersections(cercle(p(2, 0), 3), cercle(p(0, 0), 5)), [p(5, 0)])
  })
  test('séparés, intérieurs ou identiques : aucun point', () => {
    const c = cercle(p(0, 0), 5)
    expect(intersections(c, cercle(p(20, 0), 5))).toEqual([])
    expect(intersections(c, cercle(p(1, 0), 2))).toEqual([])
    expect(intersections(c, cercle(p(0, 0), 5))).toEqual([])
  })
  test('arcs trop courts : le point n’existe qu’une fois l’arc prolongé', () => {
    const a = arc(p(0, 0), 5, 0, degres(90))
    expect(intersections(a, arc(p(6, 0), 5, degres(90), degres(20)))).toEqual([])
    attendrePoints(intersections(a, arc(p(6, 0), 5, degres(90), degres(60))), [p(3, 4)])
  })
  test('arc passant par l’angle zéro', () => {
    const a = arc(p(0, 0), 5, degres(350), degres(20))
    expect(estSurTrait(p(5, 0), a)).toBe(true)
    expect(estSurTrait(p(-5, 0), a)).toBe(false)
  })
})

describe('tirages au hasard', () => {
  test('nombre de points et positions exacts sur 5000 dessins', () => {
    const h = hasard(42)
    const point = () => p(h(-1500, 1500), h(-1500, 1500))
    for (let i = 0; i < 5000; i++) {
      const [c1, c2] = [cercle(point(), h(1, 900)), cercle(point(), h(1, 900))]
      const s = segment(point(), point())
      const d = distance(c1.centre, c2.centre)
      const secants = d < c1.rayon + c2.rayon && d > Math.abs(c1.rayon - c2.rayon)
      expect(intersections(c1, c2)).toHaveLength(secants ? 2 : 0)

      const dedans = [s.a, s.b].filter((q) => distance(q, c1.centre) < c1.rayon).length
      const n = intersections(s, c1).length
      if (dedans === 1) expect(n).toBe(1)
      if (dedans === 2) expect(n).toBe(0)

      for (const [t1, t2] of [[c1, c2], [s, c1]] as const) {
        for (const q of intersections(t1, t2)) {
          expect(estSurTrait(q, t1) && estSurTrait(q, t2)).toBe(true)
        }
      }
    }
  })
})

describe('constructions à la règle et au compas', () => {
  test('médiatrice : milieu exact et angle droit, avec deux petits arcs de chaque côté', () => {
    const [a, b] = [p(120, 80), p(410, 215)]
    const direction = Math.atan2(b.y - a.y, b.x - a.x)
    const petits = (centre: Point, versLAutre: number) =>
      [-1, 1].map((cote) => arc(centre, 200, versLAutre + cote * degres(37) - degres(12), degres(24)))
    const croisements = toutesIntersections([...petits(a, direction), ...petits(b, direction + Math.PI)])
    expect(croisements).toHaveLength(2)
    const mediatrice = segment(croisements[0]!, croisements[1]!)
    attendrePoints(intersections(mediatrice, segment(a, b)), [p(265, 147.5)])
    const scalaire =
      (mediatrice.b.x - mediatrice.a.x) * (b.x - a.x) + (mediatrice.b.y - mediatrice.a.y) * (b.y - a.y)
    expect(Math.abs(scalaire)).toBeLessThan(1e-6)
  })

  test('report du rayon sur le cercle : six pas reviennent au départ', () => {
    const base = cercle(p(300, 300), 100)
    let courant = p(400, 300)
    let precedent = p(-1, -1)
    for (let i = 0; i < 6; i++) {
      const suivant = intersections(base, cercle(courant, 100))
        .sort((q, r) => distance(r, precedent) - distance(q, precedent))[0]!
      precedent = courant
      courant = suivant
    }
    expect(distance(courant, p(400, 300))).toBeLessThan(1e-6)
  })

  test('division d’une longueur en 12 par droite auxiliaire et parallèles', () => {
    const [a, b] = [p(0, 0), p(200 * Math.PI, 0)]
    const auxiliaire = (k: number) => p(30 * k, 40 * k)
    const pas = p(b.x - auxiliaire(12).x, b.y - auxiliaire(12).y)
    for (let k = 1; k < 12; k++) {
      const q = auxiliaire(k)
      const parallele = segment(q, p(q.x + pas.x, q.y + pas.y))
      attendrePoints(intersections(parallele, segment(a, b)), [p((b.x * k) / 12, 0)])
    }
  })
})

describe('fusion des traits', () => {
  test('segment repassé ou prolongé : un seul trait', () => {
    const s = fusionner(segment(p(0, 0), p(10, 0)), segment(p(15, 0), p(6, 0))) as Segment
    expect([s.a.x, s.b.x].sort((x, y) => x - y)).toEqual([0, 15])
    expect(fusionner(segment(p(0, 0), p(10, 0)), segment(p(10, 0), p(15, 0)))).not.toBeNull()
    expect(fusionner(segment(p(0, 0), p(10, 0)), segment(p(4, 0), p(6, 0)))).toEqual(segment(p(0, 0), p(10, 0)))
  })
  test('traits séparés, décalés, inclinés ou de crayons différents : rien ne fusionne', () => {
    const s = segment(p(0, 0), p(10, 0))
    expect(fusionner(s, segment(p(11, 0), p(15, 0)))).toBeNull()
    expect(fusionner(s, segment(p(0, 0.01), p(10, 0.01)))).toBeNull()
    expect(fusionner(s, segment(p(10, 0), p(15, 1)))).toBeNull()
    expect(fusionner(s, segment(p(0, 0), p(10, 0), 'fort'))).toBeNull()
    expect(fusionner(s, cercle(p(0, 0), 5))).toBeNull()
  })
  test('arcs qui se prolongent, y compris par l’angle zéro', () => {
    const a = fusionner(arc(p(0, 0), 5, degres(340), degres(30)), arc(p(0, 0), 5, degres(5), degres(40))) as Arc
    expect(a.debut).toBeCloseTo(degres(340), 9)
    expect(a.etendue).toBeCloseTo(degres(65), 9)
  })
  test('arcs séparés ou de rayons différents : rien ne fusionne', () => {
    const a = arc(p(0, 0), 5, 0, degres(30))
    expect(fusionner(a, arc(p(0, 0), 5, degres(40), degres(30)))).toBeNull()
    expect(fusionner(a, arc(p(0, 0), 5.01, 0, degres(30)))).toBeNull()
  })
  test('deux arcs qui font le tour deviennent un cercle entier', () => {
    const a = fusionner(arc(p(0, 0), 5, 0, degres(200)), arc(p(0, 0), 5, degres(190), degres(180))) as Arc
    expect(a.etendue).toBe(TOUR)
  })
  test('un trait qui comble un vide réunit ses deux voisins', () => {
    const dessin = [segment(p(0, 0), p(4, 0)), segment(p(6, 0), p(10, 0)), cercle(p(0, 0), 3)]
    const resultat = ajouterTrait(dessin, segment(p(3, 0), p(7, 0)))
    expect(resultat).toHaveLength(2)
    expect(dessin).toHaveLength(3)
    const s = resultat.find((t): t is Segment => t.type === 'segment')!
    expect(distance(s.a, s.b)).toBeCloseTo(10, 9)
    expect(distanceDroite(s.a, p(0, 0), p(1, 0))).toBe(0)
  })
})
