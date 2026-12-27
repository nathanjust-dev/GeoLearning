import { describe, expect, test } from 'vitest'
import { cercle, segment } from '../geometrie/traits'
import {
  ARBRE_VIDE,
  ajouterLigne,
  ajusterArbre,
  gommerArbre,
  modifierLigne,
  nommerLigne,
  reprendre,
  supprimerLigne,
  traitsVisibles,
} from './arbre'
import { ecartTrait } from './gestes'

const P = (x: number, y: number) => ({ x, y })
const h = (y: number) => segment(P(0, y), P(100, y))
const trois = [h(0), h(10), h(20)].reduce((a, t) => ajouterLigne(a, [t]), ARBRE_VIDE)
const numeros = (a: typeof trois) => a.lignes.map((l) => l.numero)

describe('arbre de construction', () => {
  test('chaque geste a sa ligne, même si les traits se fondent', () => {
    const a = ajouterLigne(ajouterLigne(ARBRE_VIDE, [segment(P(0, 0), P(50, 0))]), [segment(P(50, 0), P(90, 0))])
    expect(a.lignes).toHaveLength(2)
    expect(a.traits).toHaveLength(1)
    expect(supprimerLigne(a, 2).traits).toEqual([segment(P(0, 0), P(50, 0))])
  })
  test('barre de reprise : la suite attend, le nouveau trait s’insère', () => {
    const r = reprendre(trois, 1)
    expect(r.traits).toEqual([h(0)])
    const n = ajouterLigne(r, [h(5)])
    expect(numeros(n)).toEqual([1, 4, 2, 3])
    expect(n.traits).toEqual([h(0), h(5)])
    expect(reprendre(n, 4).traits).toHaveLength(4)
    expect(reprendre(trois, 9)).toBe(trois)
    expect(reprendre(trois, -3).traits).toEqual([])
  })
  test('supprimer avant ou après la barre', () => {
    const r = reprendre(trois, 2)
    expect(supprimerLigne(r, 1)).toMatchObject({ reprise: 1, traits: [h(10)] })
    expect(supprimerLigne(r, 3)).toMatchObject({ reprise: 2, traits: [h(0), h(10)] })
    expect(supprimerLigne(r, 99)).toBe(r)
  })
  test('un trait caché ne se voit plus, mais compte toujours', () => {
    const c = modifierLigne(trois, 2, { cachee: true })
    expect(c.traits).toBe(trois.traits)
    expect(traitsVisibles(c)).toEqual([h(0), h(20)])
    expect(gommerArbre(c, P(50, 10), 3)).toBe(c)
  })
  test('la gomme coupe la ligne touchée, et retire celle qui est vide', () => {
    const g = gommerArbre(trois, P(50, 10), 3)
    expect(g.lignes[1]!.morceaux).toHaveLength(2)
    expect(g.reprise).toBe(3)
    const petit = ajouterLigne(trois, [segment(P(200, 0), P(202, 0))])
    expect(gommerArbre(petit, P(201, 0), 5)).toMatchObject({ reprise: 3, traits: trois.traits })
    expect(gommerArbre(reprendre(trois, 1), P(50, 10), 3).traits).toEqual([h(0)])
  })
  test('ajuster : coupe entre les croisements, sans toucher aux données ni aux traits cachés', () => {
    const v = [segment(P(30, -5), P(30, 5)), segment(P(70, -5), P(70, 5))]
    const r = ajusterArbre(trois, P(50, 1), v, 3)!
    expect(r.retire).toEqual(segment(P(30, 0), P(70, 0)))
    expect(r.arbre.lignes[0]!.morceaux).toHaveLength(2)
    expect(r.arbre.reprise).toBe(3)
    expect(ajusterArbre(trois, P(50, 4), [], 3)).toBeNull()
    expect(ajusterArbre(ARBRE_VIDE, P(30, 0), v, 3)).toBeNull()
    expect(ajusterArbre(trois, P(50, 10), [], 3)!.arbre).toMatchObject({ reprise: 2, traits: [h(0), h(20)] })
    expect(ajusterArbre(modifierLigne(trois, 2, { cachee: true }), P(50, 10), [], 3)).toBeNull()
    expect(ajusterArbre(reprendre(trois, 1), P(50, 10), [], 3)).toBeNull()
  })
  test('noms : neutres en examen, sans rayon en géométrie de base', () => {
    const l = ajouterLigne(ARBRE_VIDE, [cercle(P(0, 0), 62.83)]).lignes[0]!
    expect(nommerLigne(l, false, true)).toBe('Cercle 1, R 62,8')
    expect(nommerLigne(l, false, false)).toBe('Cercle 1')
    expect(nommerLigne(l, true, true)).toBe('Trait 1')
    expect(nommerLigne({ ...l, nom: 'Mon arc' }, true, true)).toBe('Mon arc')
  })
})

test('écart entre la souris et un trait', () => {
  expect(ecartTrait(P(50, 3), h(0))).toBe(3)
  expect(ecartTrait(P(103, 4), h(0))).toBe(5)
  expect(ecartTrait(P(0, 12), cercle(P(0, 0), 10))).toBeCloseTo(2)
})
