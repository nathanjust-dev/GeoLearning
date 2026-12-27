import { describe, expect, test } from 'vitest'
import { longueurDeveloppee, type Virole } from '../calcul/virole'
import { perpendiculaire, petitTrait, pointSurRegle } from '../dessin/gestes'
import { arc, cercle, distance, segment, type Crayon, type Point, type Trait } from '../geometrie/traits'
import { analyser, etapesVirole, feuilleVirole, viroleDeDepart, type Mesures } from './developpeVirole'
import { verifierExercice } from './types'

const V: Virole = { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }
const A = feuilleVirole(V).a
const RIEN: Mesures = { ac: '', bd: '' }

/** Refait le tracé d'un élève, avec une droite de départ inclinée de `angle`. */
function tracer(v: Virole, a: Point, { longueur = 0, angle = 0, h1 = v.hauteur, h2 = v.hauteur, sens = 1 } = {}) {
  const l = longueur || Math.round(longueurDeveloppee(v) * 10) / 10
  const vise = { x: a.x + 100 * Math.cos(angle), y: a.y + 100 * Math.sin(angle) }
  const b = pointSurRegle(l, a, vise)
  const base = segment(a, pointSurRegle(l + 10, a, vise))
  const marque = petitTrait(b, a, vise, 6, 'fin')
  const lever = (p: Point, h: number): [Point, Segment_] => {
    const [pied, haut] = perpendiculaire(a, b, p)
    const k = (sens * -h) / 100
    const sommet = { x: pied.x + k * (haut.x - pied.x), y: pied.y + k * (haut.y - pied.y) }
    const bout = { x: pied.x + k * 1.2 * (haut.x - pied.x), y: pied.y + k * 1.2 * (haut.y - pied.y) }
    return [sommet, segment(pied, bout)]
  }
  const [d, mA] = lever(a, h1)
  const [c, mB] = lever(b, h2)
  const arcVers = (o: Point, p: Point) =>
    arc(o, distance(o, p), Math.atan2(p.y - o.y, p.x - o.x) - 0.1, 0.2)
  const contour = (crayon: Crayon) => [segment(a, b, crayon), segment(b, c, crayon), segment(c, d, crayon), segment(d, a, crayon)]
  return {
    b, c, d,
    base: [base, marque] as Trait[],
    montants: [mA, mB] as Trait[],
    hauteurs: [arcVers(a, d), arcVers(b, c)] as Trait[],
    haut: segment(d, c) as Trait,
    diagonales: [arcVers(a, c), arcVers(b, d)] as Trait[],
    contour: contour('fort') as Trait[],
  }
}
type Segment_ = ReturnType<typeof segment>

const bilan = (traits: Trait[], mesures = RIEN, v = V, a = A) => verifierExercice(etapesVirole(v, a, mesures), traits)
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
    const [base] = t.base
    expect(bilan([base!, arc(A, 628.3, -0.02, 0.04)]).faites).toBe(1)
  })
  test('diagonales mesurées à la règle', () => {
    const m = String(Math.round(Math.hypot(628.3, 150))).replace('.', ',')
    expect(bilan(rectangle, { ac: m, bd: m }).faites).toBe(4)
  })
  test('hauteur reportée une fois, puis côté du haut à l’équerre', () => {
    expect(bilan([...t.base, ...t.montants, t.hauteurs[0]!, t.haut]).faites).toBe(3)
  })
  test('traits inutiles : sans effet', () => {
    const c = [cercle({ x: 100, y: 100 }, 40), segment({ x: 20, y: 20 }, { x: 300, y: 90 })]
    expect(bilan([...c, ...rectangle, ...t.diagonales, ...t.contour]).faites).toBe(5)
  })
  test('300 viroles, droite inclinée, des deux côtés ; dans la feuille à plat', () => {
    for (let i = 1; i <= 300; i++) {
      const v = viroleDeDepart(i)
      const { a, donnees } = feuilleVirole(v)
      const angle = (Math.random() - 0.5) * 0.4
      for (const sens of [1, -1]) {
        const x = tracer(v, a, { angle, sens })
        const traits = [...x.base, ...x.montants, ...x.hauteurs, x.haut, ...x.diagonales, ...x.contour]
        expect(bilan(traits, RIEN, v, a)).toEqual({ faites: 5, erreur: null })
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
  test('feuille vide', () => attendre([], 0, /Aucune droite/))
  test('droite loin de A', () => attendre([segment({ x: 300, y: 50 }, { x: 900, y: 50 })], 0, /ne part de A/))
  test('droite à côté de A', () =>
    attendre([segment({ x: A.x, y: A.y + 2 }, { x: A.x + 700, y: A.y + 2 })], 0, /tout près de A/))
  test('droite trop courte', () => attendre([segment(A, { x: A.x + 300, y: A.y })], 0, /plus courte/))
  test('bout de trait non marqué', () => attendre([segment(A, { x: A.x + 628.3, y: A.y })], 0, /ne compte pas/))
  test('diamètre extérieur', () => attendre(avec({ longueur: 644 }).base, 0, /644 mm.*diamètre extérieur/))
  test('diamètre intérieur', () => attendre(avec({ longueur: 612.6 }).base, 0, /diamètre intérieur/))
  test('longueur sans cause connue', () => attendre(avec({ longueur: 600 }).base, 0, /trop près.*600 mm/))
  test('pas de perpendiculaire', () => attendre(t.base, 1, /pas encore de perpendiculaire/))
  test('une seule', () => attendre([...t.base, t.montants[0]!], 1, /en A est juste\. Et en B/))
  test('le petit trait qui marque B ne compte pas comme perpendiculaire', () => {
    for (const taille of [16, 30]) {
      const marque = petitTrait(t.b, A, t.b, taille, 'fin')
      attendre([t.base[0]!, marque, t.montants[0]!], 1, taille < 20 ? /Et en B/ : /en B est bien trop courte/)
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
    attendre(rectangle, 3, /AC et de BD/, { ac: '600', bd: '600' })
    attendre(rectangle, 3, /BD ne correspond/, { ac: '646', bd: '640' })
    attendre(rectangle, 3, /deux longueurs/, { ac: '646', bd: '' })
  })
  test('contour : absent, incomplet, qui dépasse', () => {
    const fini = [...rectangle, ...t.diagonales]
    attendre(fini, 4, /pas encore en trait fort/)
    attendre([...fini, ...t.contour.slice(0, 3)], 4, /le côté DA/)
    const trop = segment(A, { x: t.b.x + 8, y: t.b.y }, 'fort')
    attendre([...fini, ...t.contour.slice(1), trop], 4, /AB dépasse/)
  })
  test('constructions gommées : l’étape n’est plus validée', () => {
    expect(bilan([...t.montants, ...t.hauteurs, t.haut]).faites).toBe(0)
  })
})

test('énoncé : première virole fixe, cotes tirées dans les plages, A connu', () => {
  expect(viroleDeDepart(0)).toEqual(V)
  expect(viroleDeDepart(1, () => 0)).toEqual({ diametreExterieur: 120, epaisseur: 2, hauteur: 80 })
  expect(viroleDeDepart(1, () => 0.999)).toEqual({ diametreExterieur: 250, epaisseur: 6, hauteur: 200 })
  expect(analyser([], V, A).bases).toEqual([])
})
