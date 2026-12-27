import { describe, expect, test } from 'vitest'
import { cercle, distance, segment, type Trait } from '../geometrie/traits'
import { corrigerMediatrice, corrigerVirole, ecrireDuree, solutionMediatrice, solutionVirole } from './correction'
import { feuilleVirole, viroleDeDepart } from './developpeVirole'
import { pointsEquidistants, segmentDeDepart } from './mediatrice'
import { tracer } from './traceEleve'

const V = viroleDeDepart(0)
const { depart } = feuilleVirole(V)
const A = depart.a
const complet = (o: Parameters<typeof tracer>[2] = {}, v = V, d = depart) => {
  const t = tracer(v, d.a, o)
  return [...t.base, ...t.montants, ...t.hauteurs, t.haut, ...t.contour]
}
const corriger = (traits: Trait[], calcul = 'π × 200') => corrigerVirole(traits, V, depart, calcul)
const etats = (traits: Trait[], calcul?: string) => corriger(traits, calcul).map((c) => c.etat)
const J = 'juste'
const R = 'a-revoir'
const N = 'non-evalue'

describe('examen de la virole', () => {
  test('tracé juste, sans contrôle des diagonales', () => {
    expect(etats(complet())).toEqual([J, J, J, J])
    expect(etats(complet({ sens: -1 }), '628,3')).toEqual([J, J, J, J])
  })
  test('200 viroles au hasard', () => {
    for (let i = 1; i <= 200; i++) {
      const v = viroleDeDepart(i)
      const f = feuilleVirole(v)
      const calcul = `π × (${v.diametreExterieur} − ${v.epaisseur})`
      const c = corrigerVirole(complet({}, v, f.depart), v, f.depart, calcul)
      expect(c.map((x) => x.etat)).toEqual([J, J, J, J])
    }
  })
  test('erreur de calcul bien reportée : la construction et le contour restent justes', () => {
    const c = corriger(complet({ longueur: 644 }), 'π × 205')
    expect(c.map((x) => x.etat)).toEqual([R, J, R, J])
    expect(c[2]!.message).toMatch(/644\smm pour 628,3.*fidèle à votre calcul/)
  })
  test('mauvais diamètre au report seulement', () =>
    expect(corriger(complet({ longueur: 644 }))[2]!.message).toMatch(/diamètre extérieur/))
  test('calcul juste, mauvais report', () => expect(etats(complet({ longueur: 600 }))).toEqual([J, J, R, J]))
  test('mauvaise hauteur', () => {
    const c = corriger(complet({ h1: 140, h2: 140 }))
    expect(c.map((x) => x.etat)).toEqual([J, J, R, J])
    expect(c[2]!.message).toMatch(/hauteur 140\smm pour 150/)
  })
  test('calcul non écrit', () => expect(etats(complet(), '')).toEqual([R, J, J, J]))
  test('contour oublié ou incomplet', () => {
    const t = complet()
    expect(etats(t.slice(0, -4))).toEqual([J, J, J, R])
    expect(corriger(t.slice(0, -1))[3]!.message).toMatch(/le côté DA/)
  })
  test('feuille vide', () => {
    expect(etats([], '')).toEqual([R, R, N, N])
    expect(corriger([])[1]!.message).toMatch(/Aucun point/)
  })
  test('une seule perpendiculaire', () => {
    const t = tracer(V, A)
    const c = corriger([...t.base, t.montants[0]!])
    expect(c.map((x) => x.etat)).toEqual([J, R, N, N])
    expect(c[1]!.message).toMatch(/Et en B/)
  })
  test('perpendiculaire absente avec une mauvaise longueur : jugée sur cette longueur', () =>
    expect(corriger(tracer(V, A, { longueur: 600 }).base)[1]!.message).toMatch(/pas encore de perpendiculaire/))
  test('hauteurs différentes : pas un rectangle', () =>
    expect(etats(complet({ h1: 150, h2: 140 }))).toEqual([J, R, N, N]))
  test('figure en trait fort jugée en priorité', () => {
    const bon = tracer(V, A)
    const traits = [...complet({ longueur: 600 }), ...bon.base, ...bon.montants, ...bon.hauteurs, bon.haut]
    expect(corriger(traits)[2]!.message).toMatch(/Longueur 600\smm/)
  })
  test('la solution a les bonnes cotes, du côté choisi par l’élève', () => {
    for (const sens of [1, -1]) {
      const s = solutionVirole(complet({ sens }), V, depart).map((t) => (t.type === 'segment' ? t : null)!)
      expect(s.map((c) => Math.round(distance(c.a, c.b) * 100) / 100)).toEqual([628.32, 150, 628.32, 150])
      expect(Math.sign(A.y - s[1]!.b.y)).toBe(sens)
    }
  })
  test('correction rapide sur un dessin chargé', () => {
    const traits = complet()
    for (let i = 1; i <= 25; i++) traits.push(cercle({ x: A.x + 20 * i, y: A.y }, 15 + 5 * i))
    const t0 = performance.now()
    expect(etats(traits)).toEqual([J, J, J, J])
    expect(performance.now() - t0).toBeLessThan(1500)
  })
})

describe('examen de la médiatrice', () => {
  const [a, b] = segmentDeDepart(0)
  const arcs = [cercle(a, 80), cercle(b, 80)]
  const [p, q] = pointsEquidistants(arcs, a, b) as [typeof a, typeof a]
  const e = (traits: Trait[]) => corrigerMediatrice(traits, a, b).map((c) => c.etat)
  test('bilan par critère', () => {
    expect(e([...arcs, segment(p, q, 'fort')])).toEqual([J, J, J])
    expect(e([...arcs, segment(p, q)])).toEqual([J, J, R])
    expect(e(arcs)).toEqual([J, R, N])
    expect(e([])).toEqual([R, R, N])
    expect(e([...arcs, segment(p, { x: q.x + 1, y: q.y }, 'fort')])).toEqual([J, R, N])
    expect(e([segment(a, { x: 10, y: 10 }, 'fort')])).toEqual([R, N, N])
  })
  test('une droite juste sans construction ne valide pas la construction', () =>
    expect(e([segment(p, q, 'fort')])).toEqual([R, J, J]))
  test('solution exacte', () => {
    const s = solutionMediatrice(a, b)[0]!
    if (s.type !== 'segment') throw new Error()
    for (const x of [s.a, s.b]) expect(distance(x, a)).toBeCloseTo(distance(x, b), 9)
  })
})

test('durée', () => {
  expect(ecrireDuree(4_000)).toBe('4\u00a0s')
  expect(ecrireDuree(252_000)).toBe('4\u00a0min 12\u00a0s')
  expect(ecrireDuree(3_605_000)).toBe('1\u00a0h 0\u00a0min 5\u00a0s')
})
