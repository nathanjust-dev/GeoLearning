import { describe, expect, test } from 'vitest'
import { longueurDeveloppee, type Virole } from '../calcul/virole'
import { petitTrait } from '../dessin/gestes'
import { arc, cercle, segment, type Trait } from '../geometrie/traits'
import { analyser, cibleDe, etapesVirole, feuilleVirole, viroleDeDepart, type Mesures } from './developpeVirole'
import { tracer } from './traceEleve'
import { verifierExercice } from './types'

const V: Virole = { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }
const DEPART = feuilleVirole(V).depart
const A = DEPART.a
const RIEN: Mesures = { ac: '', bd: '', passe: false }

const bilan = (traits: Trait[], mesures = RIEN, v = V, depart = DEPART) =>
  verifierExercice(etapesVirole(v, depart, mesures), traits)
const attendre = (traits: Trait[], faites: number, message: RegExp, mesures = RIEN) => {
  const r = bilan(traits, mesures)
  expect(r.erreur?.message).toMatch(message)
  expect(r.faites).toBe(faites)
}
const t = tracer(V, A)
const rectangle = [...t.base, ...t.montants, ...t.hauteurs, t.haut]

describe('virole : tracés acceptés', () => {
  test('chaque étape, dans l’ordre', () => {
    expect(bilan(t.base).faites).toBe(1)
    expect(bilan([...t.base, ...t.montants]).faites).toBe(2)
    expect(bilan(rectangle).faites).toBe(3)
    expect(bilan([...rectangle, ...t.diagonales]).faites).toBe(4)
    expect(bilan([...rectangle, ...t.diagonales, ...t.contour])).toEqual({ faites: 5, erreur: null })
  })
  test('longueur reportée au compas', () => {
    expect(bilan([arc(A, 628.3, -0.02, 0.04)]).faites).toBe(1)
  })
  test('diagonales mesurées à la règle', () => {
    const m = String(Math.round(Math.hypot(628.3, 150))).replace('.', ',')
    expect(bilan(rectangle, { ac: m, bd: m, passe: false }).faites).toBe(4)
  })
  test('contrôle des diagonales passé : le contour reste demandé', () => {
    const passe = { ...RIEN, passe: true }
    expect(bilan(rectangle, passe).faites).toBe(4)
    expect(bilan([...rectangle, ...t.contour], passe).faites).toBe(5)
  })
  test('hauteur reportée une fois, puis côté du haut à l’équerre', () => {
    expect(bilan([...t.base, ...t.montants, t.hauteurs[0]!, t.haut]).faites).toBe(3)
  })
  test('traits inutiles : sans effet', () => {
    const c = [cercle({ x: 100, y: 100 }, 40), segment({ x: 20, y: 20 }, { x: 300, y: 90 })]
    expect(bilan([...c, ...rectangle, ...t.diagonales, ...t.contour]).faites).toBe(5)
  })
  test('300 viroles, des deux côtés de la ligne, dans la feuille', () => {
    for (let i = 1; i <= 300; i++) {
      const v = viroleDeDepart(i)
      const { depart, donnees } = feuilleVirole(v)
      const { a, ligne } = depart
      expect(ligne.a.y).toBe(ligne.b.y)
      expect(ligne.b.x - a.x).toBeGreaterThan(longueurDeveloppee(v) + 20)
      for (const sens of [1, -1]) {
        const x = tracer(v, a, { sens })
        const traits = [...x.base, ...x.montants, ...x.hauteurs, x.haut, ...x.diagonales, ...x.contour]
        expect(bilan(traits, RIEN, v, depart)).toEqual({ faites: 5, erreur: null })
      }
      const plat = tracer(v, a)
      for (const p of [a, plat.b, plat.c, plat.d]) {
        expect(p.x > 20 && p.x < donnees.largeur - 20 && p.y > 20 && p.y < donnees.hauteur - 20).toBe(true)
      }
    }
  })
  test('tolérance de ± 1 mm sur la longueur', () => {
    expect(bilan(tracer(V, A, { longueur: 629.2 }).base).faites).toBe(1)
    expect(bilan(tracer(V, A, { longueur: 629.5 }).base).faites).toBe(0)
    expect(bilan(tracer(V, A, { longueur: 627.2 }).base).faites).toBe(0)
  })
})

describe('virole : erreurs expliquées', () => {
  const avec = (o: Parameters<typeof tracer>[2]) => tracer(V, A, o)
  test('feuille vide', () => attendre([], 0, /Aucun point/))
  test('traits à côté de la ligne', () =>
    attendre([segment({ x: 300, y: 50 }, { x: 900, y: 50 })], 0, /ne croisent pas/))
  test('ligne repassée, sans point marqué', () =>
    attendre([segment(A, { x: A.x + 628.3, y: A.y })], 0, /ne marque pas un point/))
  test('diamètre extérieur', () => attendre(avec({ longueur: 644 }).base, 0, /644 mm.*diamètre extérieur/))
  test('diamètre intérieur', () => attendre(avec({ longueur: 612.6 }).base, 0, /diamètre intérieur/))
  test('longueur sans cause connue', () => attendre(avec({ longueur: 600 }).base, 0, /trop près.*600 mm/))
  test('pas de perpendiculaire', () => attendre(t.base, 1, /pas encore de perpendiculaire/))
  test('une seule', () => attendre([...t.base, t.montants[0]!], 1, /en A est juste\. Et en B/))
  test('le petit trait qui marque B ne compte pas comme perpendiculaire', () => {
    for (const taille of [16, 30]) {
      const marque = petitTrait(t.b, A, t.b, taille, 'fin')
      attendre([marque, t.montants[0]!], 1, taille < 20 ? /Et en B/ : /en B est bien trop courte/)
    }
  })
  test('penchée', () => {
    const penche = segment(A, { x: A.x + 5, y: A.y - 180 })
    attendre([...t.base, penche, t.montants[1]!], 1, /pas perpendiculaire/)
  })
  test('à côté du point', () => {
    const decale = segment({ x: A.x + 2, y: A.y }, { x: A.x + 2, y: A.y - 180 })
    attendre([...t.base, decale, t.montants[1]!], 1, /à côté de A/)
  })
  test('de part et d’autre', () =>
    attendre([...t.base, t.montants[0]!, avec({ sens: -1 }).montants[1]!], 1, /côté différent/))
  test('hauteur non reportée', () => attendre([...t.base, ...t.montants], 2, /pas encore reportée/))
  test('perpendiculaire trop courte', () =>
    attendre([...t.base, t.montants[1]!, segment(A, { x: A.x, y: A.y - 100 })], 2, /en A est plus courte/))
  test('hauteur d’un seul côté', () => attendre([...t.base, ...t.montants, t.hauteurs[0]!], 2, /au-dessus de A/))
  test('mauvaise hauteur', () => {
    const f = avec({ h1: 140, h2: 140 })
    attendre([...t.base, ...t.montants, ...f.hauteurs, f.haut], 2, /140 mm de A/)
  })
  test('rectangle non fermé', () => attendre([...t.base, ...t.montants, ...t.hauteurs], 2, /fermer/))
  test('côté du haut posé à l’œil', () => {
    const haut = segment({ x: t.d.x - 5, y: t.d.y + 0.4 }, { x: t.c.x + 5, y: t.c.y + 0.6 })
    attendre([...t.base, ...t.montants, haut], 2, /./)
    attendre([...t.base, ...t.montants, ...t.hauteurs, haut], 2, /tout près des bons points/)
  })
  test('diagonales : rien, une seule, mesures fausses', () => {
    attendre(rectangle, 3, /pas encore de comparaison/)
    attendre([...rectangle, t.diagonales[0]!], 3, /autre/)
    attendre(rectangle, 3, /AC et de BD/, { ...RIEN, ac: '600', bd: '600' })
    attendre(rectangle, 3, /BD ne correspond/, { ...RIEN, ac: '646', bd: '640' })
    attendre(rectangle, 3, /deux longueurs/, { ...RIEN, ac: '646' })
  })
  test('contour : absent, incomplet, qui dépasse', () => {
    const fini = [...rectangle, ...t.diagonales]
    attendre(fini, 4, /pas encore en trait fort/)
    attendre([...fini, ...t.contour.slice(0, 3)], 4, /le côté DA/)
    const trop = segment(A, { x: t.b.x + 8, y: t.b.y }, 'fort')
    attendre([...fini, ...t.contour.slice(1), trop], 4, /AB dépasse/)
  })
  test('constructions gommées : l’étape n’est plus validée', () => {
    expect(bilan([...t.base, ...t.montants, t.haut]).faites).toBe(2)
    expect(bilan([t.haut]).faites).toBe(0)
  })
})

test('énoncé : première virole fixe, cotes tirées dans les plages, A connu', () => {
  expect(viroleDeDepart(0)).toEqual(V)
  expect(viroleDeDepart(1, () => 0)).toEqual({ diametreExterieur: 120, epaisseur: 2, hauteur: 80 })
  expect(viroleDeDepart(1, () => 0.999)).toEqual({ diametreExterieur: 250, epaisseur: 6, hauteur: 200 })
  expect(analyser([], cibleDe(V), DEPART).bases).toEqual([])
})
