import { describe, expect, test } from 'vitest'
import { arc, cercle, distance, segment, type Crayon, type Point, type Trait } from '../geometrie/traits'
import { creerMediatrice, pointsEquidistants, segmentDeDepart } from './mediatrice'
import { verifierExercice } from './types'

const [A, B] = segmentDeDepart(0)
const ex = creerMediatrice(A, B)
const AB = distance(A, B)
const bilan = (traits: Trait[]) => verifierExercice(ex.etapes, traits)
const cercles = (rA: number, rB = rA) => [cercle(A, rA), cercle(B, rB)]
const droite = (traits: Trait[], crayon: Crayon = 'fort') => {
  const [p, q] = pointsEquidistants(traits, A, B)
  return segment(p!, q!, crayon)
}
const attendre = (traits: Trait[], faites: number, message: RegExp) => {
  const r = bilan(traits)
  expect(r.faites).toBe(faites)
  expect(r.erreur?.message).toMatch(message)
}

describe('médiatrice : méthodes acceptées', () => {
  const classique = cercles(80)
  test('méthode classique, en trois étapes', () => {
    expect(bilan(classique).faites).toBe(2)
    expect(bilan([...classique, droite(classique)])).toEqual({ faites: 3, erreur: null })
  })
  test('rayon égal à AB', () => {
    const c = cercles(AB)
    expect(bilan([...c, droite(c)]).faites).toBe(3)
  })
  test('deux ouvertures différentes, du même côté de AB', () => {
    const haut = (o: Point, r: number) => arc(o, r, Math.PI, Math.PI)
    const c = [haut(A, 80), haut(B, 80), haut(A, 110), haut(B, 110)]
    const [p, q] = pointsEquidistants(c, A, B)
    const m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }
    expect(pointsEquidistants(c, A, B)).toHaveLength(2)
    const loin = distance(p!, m) > distance(q!, m) ? p! : q!
    const oppose = { x: 2 * m.x - loin.x, y: 2 * m.y - loin.y }
    expect(bilan([...c, segment(loin, oppose, 'fort')]).faites).toBe(3)
  })
  test('traits inutiles en plus : sans effet', () => {
    const c = [...classique, cercle({ x: 50, y: 50 }, 20), segment({ x: 5, y: 5 }, { x: 90, y: 8 })]
    expect(bilan([...c, droite(classique)]).faites).toBe(3)
  })
  test('juste sur 500 segments tirés au hasard, et toujours dans la feuille', () => {
    for (let i = 1; i <= 500; i++) {
      const [a, b] = segmentDeDepart(i)
      const r = distance(a, b) * 0.65
      const e = creerMediatrice(a, b)
      const c = [cercle(a, r), cercle(b, r)]
      const [p, q] = pointsEquidistants(c, a, b)
      expect(verifierExercice(e.etapes, [...c, segment(p!, q!, 'fort')]).faites).toBe(3)
      for (const s of [a, b, p!, q!]) {
        expect(s.x > 10 && s.x < 410 && s.y > 10 && s.y < 287).toBe(true)
      }
    }
  })
})

describe('médiatrice : erreurs expliquées', () => {
  test('feuille vide', () => attendre([], 0, /aucun arc/))
  test('arcs centrés ailleurs', () => attendre([cercle({ x: 100, y: 100 }, 30)], 0, /ni de A ni de B/))
  test('un seul côté', () => attendre([cercle(A, 80)], 0, /depuis A\. Et depuis B/))
  test('ouverture changée, arcs qui se croisent', () => attendre(cercles(80, 85), 0, /plus près de A/))
  test('ouverture changée, arcs qui ne se croisent pas', () =>
    attendre(cercles(30, 35), 0, /pas le même rayon/))
  test('ouverture trop petite', () => attendre(cercles(AB / 2 - 1), 0, /trop petit/))
  test('arcs trop courts', () =>
    attendre([arc(A, 80, 3, 0.2), arc(B, 80, 0, 0.2)], 0, /trop courts/))
  test('un seul croisement', () =>
    attendre([arc(A, 80, Math.PI, Math.PI), cercle(B, 80)], 1, /il est seul/))
  test('pas de droite', () => attendre(cercles(80), 2, /aucune droite/))
  test('le résultat n’a pas à être repassé en trait fort (D118)', () => {
    const c = cercles(80)
    expect(bilan([...c, droite(c, 'fin')]).faites).toBe(3)
  })
  test('droite trop courte', () => {
    const c = cercles(80)
    const s = droite(c)
    const presDuBout = { x: s.a.x + 0.2 * (s.b.x - s.a.x), y: s.a.y + 0.2 * (s.b.y - s.a.y) }
    attendre([...c, segment(s.a, presDuBout, 'fort')], 2, /s’arrête avant/)
  })
  test('droite par un seul croisement', () => {
    const c = cercles(80)
    const s = droite(c)
    attendre([...c, segment(s.a, { x: s.b.x + 3, y: s.b.y }, 'fort')], 2, /manque l’autre/)
  })
  test('droite posée à l’œil, à 0,1 mm près : refusée', () => {
    const c = cercles(80)
    const s = droite(c)
    const decalee = segment({ x: s.a.x + 0.1, y: s.a.y }, { x: s.b.x + 0.1, y: s.b.y }, 'fort')
    attendre([...c, decalee], 2, /à l’œil/)
  })
  test('cause inconnue : l’application le dit', () => {
    attendre([...cercles(80), segment({ x: 10, y: 10 }, { x: 60, y: 200 }, 'fort')], 2, /ne reconnais pas/)
  })
  test('constructions gommées : la première étape n’est plus validée', () => {
    const c = cercles(80)
    attendre([droite(c)], 0, /aucun arc/)
  })
})
