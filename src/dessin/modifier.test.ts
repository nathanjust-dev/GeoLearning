import { describe, expect, test } from 'vitest'
import { calculer, lireCote } from '../calcul/calcul'
import { intersections } from '../geometrie/intersections'
import { cercle, distance, segment, type Arc, type Point, type Trait } from '../geometrie/traits'
import { creerMediatrice } from '../niveaux/mediatrice'
import { verifierExercice } from '../niveaux/types'
import { ARBRE_VIDE, ajouterLigne, ajusterArbre, prolongerArbre, saisirBout, supprimerLigne, type Arbre } from './arbre'
import { coteDe, cotesDonnees, valeursNommees } from './cotes'
import { arcSuivi, traitFini } from './croquis'
import { coter, delier, lier, reduire, rendreEntier } from './modifier'

const P = (x: number, y: number) => ({ x, y })
const [A, B] = [P(100, 150), P(220, 150)]
const deux = ajouterLigne(ajouterLigne(ARBRE_VIDE, [cercle(A, 80)], 'rond'), [cercle(B, 80)], 'rond')
const cotes = (a: Arbre) => a.lignes.map((l) => coteDe(l)?.mm)
const croisements = (a: Arbre) => a.traits.flatMap((t, i) => a.traits.slice(i + 1).flatMap((u) => intersections(t, u)))
const contient = (points: Point[], p: Point) => points.some((q) => distance(p, q) < 1e-6)
const attendus = (r: number) => [-1, 1].map((s) => P(160, 150 + s * Math.sqrt(r * r - 3600)))

describe('cotes et liens', () => {
  test('changer un rayon garde le centre, changer une longueur garde le départ', () => {
    const a = ajouterLigne(deux, [segment(A, B)], 'segment')
    const c = coter(coter(a, 1, 65.5, []), 3, 50, [])
    expect(c.lignes[0]!.morceaux).toEqual([cercle(A, 65.5)])
    expect(c.lignes[2]!.morceaux[0]).toEqual(segment(A, P(150, 150)))
    // Le nouveau bout est marqué par un vrai croisement.
    expect(contient(croisements(c), P(150, 150))).toBe(true)
    expect(cotes(coter(c, 3, 70, []))).toEqual([65.5, 80, 70])
    expect(coter(a, 1, 80, [])).toBe(a)
    expect(coter(a, 1, 0, [])).toBe(a)
  })
  test('deux cotes liées changent ensemble, dans les deux sens', () => {
    const l = lier(coter(deux, 2, 70, []), 1, 2, [])
    expect(cotes(l)).toEqual([80, 80])
    expect(cotes(coter(l, 1, 90, []))).toEqual([90, 90])
    expect(cotes(coter(l, 2, 95, []))).toEqual([95, 95])
    expect(cotes(coter(delier(l, 2), 1, 90, []))).toEqual([90, 80])
    expect(delier(l, 2).lignes.every((x) => x.lien === undefined)).toBe(true)
  })
  test('trois traits liés, puis un effacé, puis deux', () => {
    const t = ajouterLigne(deux, [segment(A, P(130, 150))], 'segment')
    const l = lier(lier(t, 1, 2, []), 1, 3, [])
    expect(cotes(coter(l, 3, 60, []))).toEqual([60, 60, 60])
    const deuxRestes = supprimerLigne(l, 1)
    expect(cotes(coter(deuxRestes, 2, 55, []))).toEqual([55, 55])
    expect(supprimerLigne(deuxRestes, 2).lignes[0]!.lien).toBeUndefined()
  })
  test('changer de groupe ne modifie pas l’ancien', () => {
    let a = ajouterLigne(ajouterLigne(deux, [cercle(P(50, 50), 20)], 'rond'), [cercle(P(300, 50), 30)], 'rond')
    a = lier(lier(a, 1, 2, []), 3, 4, [])
    a = lier(a, 3, 2, [])
    expect(cotes(a)).toEqual([80, 20, 20, 20])
    expect(cotes(coter(a, 1, 77, []))).toEqual([77, 20, 20, 20])
  })
  test('un trait lié que l’on étire quitte son lien, un arc prolongé le garde', () => {
    const s = [0, 20].reduce((a, y) => ajouterLigne(a, [segment(P(0, y), P(100, y))], 'segment'), ARBRE_VIDE)
    const l = lier(s, 1, 2, [])
    const etire = prolongerArbre(l, saisirBout(l, P(99, 0), 3)!, P(130, 0), [], 2)!.arbre
    expect(etire.lignes.every((x) => x.lien === undefined)).toBe(true)
    const coupe = ajusterArbre(lier(deux, 1, 2, []), P(20, 150), [], 3)!.arbre
    expect(cotes(coter(coupe, 1, 85, []))).toEqual([85, 85])
  })
  test('une droite entière et un segment coupé n’ont pas de cote', () => {
    const d = ajouterLigne(ARBRE_VIDE, [segment(P(0, 0), P(400, 0))], 'droite')
    expect(coteDe(d.lignes[0]!)).toBeNull()
    const s = ajouterLigne(ARBRE_VIDE, [segment(P(0, 0), P(100, 0))], 'segment')
    const v = [30, 70].map((x) => segment(P(x, -5), P(x, 5)))
    expect(coteDe(ajusterArbre(s, P(50, 0), v, 3)!.arbre.lignes[0]!)).toBeNull()
  })
  test('un segment à longueur imposée se cote malgré sa marque de bout', () => {
    const a = ajouterLigne(ARBRE_VIDE, traitFini(A, B, 'fin', true), 'segment')
    expect(cotes(a)).toEqual([120])
    const c = coter(a, 1, 40, [])
    expect(c.lignes[0]!.morceaux).toEqual(traitFini(A, P(140, 150), 'fin', true))
  })
})

describe('réduire aux croisements', () => {
  const [haut, bas] = attendus(80) as [Point, Point]
  const reduits = reduire(reduire(deux, haut, [], 3), P(bas.x + 1, bas.y), [], 3)

  test('chaque cercle ne garde qu’un petit arc par croisement, et le croisement reste exact', () => {
    expect(reduits.traits).toHaveLength(4)
    expect(reduits.traits.every((t) => (t as Arc).rayon * (t as Arc).etendue < 13)).toBe(true)
    expect(contient(croisements(reduits), haut) && contient(croisements(reduits), bas)).toBe(true)
    expect(rendreEntier(reduits, 1).lignes[0]!.morceaux).toEqual([cercle(A, 80)])
    expect(reduire(reduits, haut, [], 3)).toBe(reduits)
  })
  test('la médiatrice se construit avec ces petits arcs seulement', () => {
    const { etapes } = creerMediatrice(A, B)
    const fini = ajouterLigne(reduits, [segment(haut, bas)], 'segment')
    expect(verifierExercice(etapes, reduits.traits).faites).toBe(2)
    expect(verifierExercice(etapes, fini.traits).faites).toBe(3)
  })
  test('les petits arcs suivent le croisement quand la cote liée change', () => {
    const c = coter(lier(reduits, 1, 2, []), 1, 100, [])
    for (const p of attendus(100)) expect(contient(croisements(c), p)).toBe(true)
    const seul = coter(reduits, 1, 95, [])
    expect(croisements(seul)).toHaveLength(2)
    // Rayon trop court : plus aucun croisement, mais rien ne casse.
    const court = coter(lier(reduits, 1, 2, []), 1, 30, [])
    expect(cotes(court)).toEqual([30, 30])
    expect(croisements(court)).toHaveLength(0)
  })
  test('les coups de compas de l’outil Arc suivent aussi leur croisement', () => {
    const coup = (c: Point, r: number) =>
      arcSuivi(c, r, Math.atan2(haut.y - c.y, haut.x - c.x) - 0.1, 0.25, 'fin') as Trait
    const a = lier(ajouterLigne(ajouterLigne(ARBRE_VIDE, [coup(A, 80)], 'rond'), [coup(B, 80)], 'rond'), 1, 2, [])
    expect(contient(croisements(coter(a, 1, 110, [])), attendus(110)[0]!)).toBe(true)
  })
  test('les cercles passent avant la droite, qui se réduit au clic suivant', () => {
    const avec = ajouterLigne(deux, [segment(P(160, 20), P(160, 280))], 'segment')
    const un = reduire(avec, haut, [], 3)
    expect(un.lignes.map((l) => !!l.entier)).toEqual([true, true, false])
    const deuxieme = reduire(un, haut, [], 3)
    expect(deuxieme.lignes[2]!.entier).toBeDefined()
    expect(distance((deuxieme.lignes[2]!.morceaux[0] as { a: Point }).a, haut)).toBeCloseTo(6)
    expect(coteDe(deuxieme.lignes[2]!)!.mm).toBe(260)
  })
  test('loin d’un croisement, on marque l’endroit cliqué', () => {
    const r = reduire(deux, P(21, 150), [], 3)
    expect(r.lignes.map((l) => !!l.entier)).toEqual([true, false])
    expect(reduire(deux, P(100, 150), [], 3)).toBe(deux)
  })
  test('le croisement avec une donnée est suivi aussi', () => {
    const ligne = segment(P(0, 150), P(400, 150))
    const r = reduire(ajouterLigne(ARBRE_VIDE, [cercle(A, 80)], 'rond'), P(180, 150), [ligne], 3)
    expect(intersections(coter(r, 1, 50, [ligne]).traits[0]!, ligne)).toEqual([P(150, 150)])
  })
})

describe('calculs avec des noms de cotes', () => {
  const O = P(130, 150)
  const donnees = cotesDonnees(
    [
      cercle(O, 75),
      cercle(P(295, 150), 32),
      segment(O, P(295, 150)),
      segment(P(10, 10), P(60, 10)),
      segment(P(0, 0), P(6, 0)),
    ],
    [
      { nom: 'O', position: O },
      { nom: 'Q', position: P(295, 150) },
      { nom: 'a', position: P(10, 10) },
      { nom: 'a′', position: P(60, 10) },
    ],
  )
  const v = valeursNommees(donnees, deux)
  test('noms des données et des traits', () => {
    expect(v).toEqual({ RO: 75, RQ: 32, OQ: 165, a: 50, R1: 80, R2: 80 })
  })
  test.each([
    ['RO − RQ', 43],
    ['=ro-rq', 43],
    ['75-32', 43],
    ['(RO+RQ)/2', 53.5],
    ['2RQ', 64],
    ['R1 × 2 + a', 210],
    ['60,5 mm', 60.5],
    ['=pi*10', 31.4159265],
  ])('%s', (texte, mm) => expect(lireCote(texte, v)).toBeCloseTo(mm, 6))
  test.each(['', '=', 'RO−', 'RQ − RO', 'R9', 'RZ', '0', 'R12', '3 4 RO RO)'])('refuse « %s »', (texte) =>
    expect(lireCote(texte, v)).toBeNull(),
  )
  test('un arc donné sans son centre n’est pas coté : la flèche montrerait le centre', () => {
    expect(cotesDonnees([cercle(P(50, 50), 40)], [{ nom: 'A', position: P(90, 50) }])).toEqual([])
  })
  test('sans noms, le calcul reste le même', () => {
    expect(calculer('π × (205 − 5)')).toBeCloseTo(628.3185, 3)
    expect(calculer('RO − RQ')).toBeNull()
  })
})
