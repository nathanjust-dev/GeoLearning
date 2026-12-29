import { describe, expect, test } from 'vitest'
import { petitTrait } from '../dessin/gestes'
import {
  arc,
  cercle,
  courbe,
  distance,
  segment,
  suivreCourbe,
  type Courbe,
  type Point,
  type Trait,
} from '../geometrie/traits'
import { corrigerBiais } from './correctionBiais'
import {
  biaisDeDepart,
  constructionBiais,
  etapesBiais,
  feuilleBiais,
  hauteursBiais,
  solutionBiais,
  type Biais,
} from './developpeBiais'
import { verifierExercice } from './types'

const V: Biais = { diametreExterieur: 205, epaisseur: 5, grande: 200, petite: 100 }
const F = feuilleBiais(V)
const A = F.depart.a
const L = 628.3
const E = constructionBiais(V, F, L)
const [cercle12, generatrices, divisions, montants, rappels, [bord]] = E as [
  Trait[],
  Trait[],
  Trait[],
  Trait[],
  Trait[],
  [Courbe],
]
const jusqua = (n: number) => E.slice(0, n).flat()
const bilan = (traits: Trait[], b = V, f = F) => verifierExercice(etapesBiais(b, f), traits)
const attendre = (traits: Trait[], faites: number, message: RegExp) => {
  const r = bilan(traits)
  expect(r.erreur?.message).toMatch(message)
  expect(r.faites).toBe(faites)
}
const H = hauteursBiais(V)
const pied = (k: number, l = L): Point => ({ x: A.x + (k * l) / 12, y: A.y })
const montant = (p: Point, h = 215) => segment(p, { x: p.x, y: p.y - h })
/** Report au compas : la hauteur portée par un petit arc depuis le pied. */
const report = (p: Point, h: number) => arc(p, h, -Math.PI / 2 - 0.05, 0.1)
const marque = (p: Point) => petitTrait(p, A, pied(12), 12, 'fin')

/** Développé complet au compas, sans les vues : longueur et hauteurs au choix. */
function developpe(l = L, hauteurs = H, avecCourbe = true): Trait[] {
  const pieds = H.map((_, k) => pied(k, l))
  return [
    ...pieds.slice(1).map(marque),
    ...pieds.map((p) => montant(p, 260)),
    ...pieds.map((p, k) => report(p, hauteurs[k]!)),
    ...(avecCourbe ? [courbe(pieds.map((p, k) => ({ x: p.x, y: p.y - hauteurs[k]! })))] : []),
  ]
}

describe('virole en biais : exactitude', () => {
  test('hauteurs sur la fibre neutre, retrouvées par la projection', () => {
    expect(H.slice(0, 7).map((h) => Math.round(h * 10) / 10)).toEqual([101.2, 107.8, 125.6, 150, 174.4, 192.2, 198.8])
    // Sur la vue de face, la droite qui va de 200 à 100 sur 205 mm, à R cos θ de l'axe.
    H.forEach((h, k) => expect(h).toBeCloseTo(150 - (100 / 205) * 100 * Math.cos((k * Math.PI) / 6), 9))
    bord.points.forEach((p, k) => expect(A.y - p.y).toBeCloseTo(H[k]!, 9))
  })
  test('la courbe par les treize points reste à moins de 0,5 mm de la vraie courbe', () => {
    for (let i = 0; i < 200; i++) {
      const b = biaisDeDepart(i)
      const f = feuilleBiais(b)
      const [fond, , c] = solutionBiais(b, f.depart) as [{ a: Point; b: Point }, Trait, Courbe]
      const l = fond.b.x - fond.a.x
      expect(l).toBeCloseTo(Math.PI * (b.diametreExterieur - b.epaisseur), 9)
      const amplitude = ((b.grande - b.petite) / 2) * ((b.diametreExterieur - b.epaisseur) / b.diametreExterieur)
      const ecarts = suivreCourbe(c).map((p) => {
        const angle = ((p.x - fond.a.x) / l) * 2 * Math.PI
        return Math.abs(fond.a.y - p.y - ((b.grande + b.petite) / 2 - amplitude * Math.cos(angle)))
      })
      expect(Math.max(...ecarts)).toBeLessThan(0.5)
    }
  })
})

describe('virole en biais : tracés acceptés', () => {
  test('chaque étape, dans l’ordre, hauteurs projetées', () => {
    for (let n = 0; n <= 6; n++) expect(bilan(jusqua(n)).faites).toBe(n)
  })
  test('hauteurs reportées au compas', () => {
    expect(bilan([...jusqua(4), ...H.map((h, k) => report(pied(k), h)), bord])).toEqual({ faites: 6, erreur: null })
  })
  test('développé juste sans les vues : la méthode reste libre (D22)', () =>
    expect(bilan(developpe())).toEqual({ faites: 6, erreur: null }))
  test('courbe tracée de droite à gauche', () =>
    expect(bilan([...jusqua(5), courbe([...bord.points].reverse())]).faites).toBe(6))
  test('douzième arrondi à 52,4 : dans la tolérance', () => expect(bilan(developpe(12 * 52.4)).faites).toBe(6))
  test('demi-cercle seulement divisé', () => {
    const { centre: c, rayon: r } = F.vues
    const p = (k: number) => ({ x: c.x + r * Math.cos((k * Math.PI) / 6), y: c.y + r * Math.sin((k * Math.PI) / 6) })
    expect(
      bilan([cercle(c, r), ...[1, 2, 4, 5].map((k) => segment(c, { x: 2 * p(k).x - c.x, y: 2 * p(k).y - c.y }))])
        .faites,
    ).toBe(1)
  })
  test('250 viroles, dans la feuille, avec la longueur au dixième', () => {
    for (let i = 1; i <= 250; i++) {
      const b = biaisDeDepart(i)
      const f = feuilleBiais(b)
      const l = Math.round(Math.PI * (b.diametreExterieur - b.epaisseur) * 10) / 10
      const etapes = constructionBiais(b, f, l)
      expect(bilan(etapes.flat(), b, f)).toEqual({ faites: 6, erreur: null })
      // Les cinq premières étapes sont justes sans le secours du résultat final.
      expect(bilan(etapes.slice(0, 5).flat(), b, f).faites).toBe(5)
      expect(f.depart.a.y).toBe(f.vues.coupe.a.y + b.grande)
      for (const p of (etapes[5]![0] as Courbe).points) {
        expect(p.x > 20 && p.x < f.donnees.largeur - 20 && p.y > 20 && p.y < f.donnees.hauteur - 20).toBe(true)
      }
      expect(corrigerBiais(etapes.flat(), b, f.depart, String(l)).map((c) => c.etat)).toEqual(Array(4).fill('juste'))
    }
  })
  test('cotes : première virole fixe, puis dans les plages', () => {
    expect(biaisDeDepart(0)).toEqual(V)
    expect(biaisDeDepart(1, () => 0)).toEqual({ diametreExterieur: 120, epaisseur: 2, petite: 60, grande: 140 })
    expect(biaisDeDepart(1, () => 0.999)).toEqual({ diametreExterieur: 250, epaisseur: 6, petite: 120, grande: 260 })
  })
})

describe('virole en biais : erreurs expliquées', () => {
  const { centre: C, rayon: R } = F.vues
  const p = (k: number, r = R) => ({
    x: C.x + r * Math.cos((k * Math.PI) / 6),
    y: C.y + r * Math.sin((k * Math.PI) / 6),
  })
  const rayons = (r: number) => [1, 2, 4, 5].map((k) => segment(C, p(k, r)))

  test('cercle à diviser', () => {
    attendre([], 0, /pas encore tracé/)
    attendre([cercle(C, 200)], 0, /diamètre moyen/)
    attendre([cercle(C, 90)], 0, /90 mm n’est pas/)
    attendre([cercle(C, R)], 0, /reste à le diviser/)
    attendre(cercle12.slice(0, 3), 0, /Il manque encore 3 divisions/)
    attendre([cercle(p(0, 102.5), 102.5), cercle(p(6, 102.5), 102.5)], 0, /cercle extérieur/)
    attendre([cercle(C, R), ...rayons(R - 1)], 0, /cercle intérieur/)
  })
  test('génératrices', () => {
    attendre(jusqua(1), 1, /génératrices 1, 2, 3, 5, 6 et 7/)
    attendre([...cercle12, ...generatrices.slice(1)], 1, /la génératrice 1 /)
    attendre([...cercle12, ...generatrices.slice(1), segment(p(0), { x: p(0).x, y: A.y })], 1, /avant la coupe/)
    attendre([...cercle12, ...generatrices.slice(1), segment(p(0), { x: p(0).x - 8, y: 60 })], 1, /pas parallèle/)
    attendre([...cercle12, segment(p(1, 102.5), { x: p(1, 102.5).x, y: 40 })], 1, /cercle extérieur/)
  })
  test('longueur et divisions', () => {
    attendre(jusqua(2), 2, /Aucun point/)
    attendre([...jusqua(2), marque(pied(1, 644))], 2, /trop près/)
    attendre([...jusqua(2), marque(pied(12, 644))], 2, /diamètre extérieur/)
    attendre([...jusqua(2), ...divisions.slice(0, 7)], 2, /dernier point marqué est à 366,5 mm/)
    attendre([...jusqua(2), divisions[11]!], 2, /B est juste\. Il manque encore 11 divisions/)
    attendre([...jusqua(2), ...divisions.slice(1), marque(pied(1.1))], 2, /ne tombe pas sur une division/)
    const corde = 12 * 200 * Math.sin(Math.PI / 12)
    attendre([...jusqua(2), ...divisions.map((_, k) => marque(pied(k + 1, corde)))], 2, /corde.*il manque 7,2 mm/)
  })
  test('petits traits fondus dans les perpendiculaires (D41) : les divisions restent marquées', () => {
    const fondus = montants.map((_, k) =>
      segment({ x: pied(k).x, y: A.y + (k ? 6 : 0) }, { x: pied(k).x, y: A.y - 215 }),
    )
    expect(bilan([...jusqua(2), ...fondus, ...rappels, bord]).faites).toBe(6)
    expect(bilan([...jusqua(2), ...fondus, ...rappels]).faites).toBe(5)
  })
  test('perpendiculaires', () => {
    attendre(jusqua(3), 3, /pas encore de perpendiculaire/)
    attendre([...jusqua(3), ...montants.slice(0, 12)], 3, /encore 1 perpendiculaire sur treize/)
    const sauf = [...jusqua(3), ...montants.slice(0, 12)]
    attendre([...sauf, segment(pied(12), { x: pied(12).x, y: A.y + 200 })], 3, /sous la ligne/)
    attendre([...sauf, montant(pied(12), 40)], 3, /trop courte/)
    attendre([...sauf, segment(pied(12), { x: pied(12).x + 4, y: A.y - 200 })], 3, /pas perpendiculaire/)
    attendre([...sauf, montant({ x: pied(12).x + 1.5, y: A.y })], 3, /à côté/)
  })
  test('hauteurs', () => {
    attendre(jusqua(4), 4, /Aucune hauteur/)
    attendre([...jusqua(4), ...rappels.slice(1)], 4, /manque sur la perpendiculaire 1\./)
    attendre([...jusqua(3), ...montants.map((_, k) => montant(pied(k), 180)), ...rappels], 4, /6, 7 et 8 s’arrêtent/)
    const envers = [...H.slice(6), ...H.slice(1, 7)]
    attendre(
      [...jusqua(4), ...montants.map((_, k) => montant(pied(k), 230)), ...envers.map((h, k) => report(pied(k), h))],
      4,
      /la plus longue/,
    )
    const seul = (k: number, h: number) => [...jusqua(4), ...H.map((x, i) => report(pied(i), i === k ? h : x))]
    attendre(seul(0, 100), 4, /extérieur de la tôle/)
    attendre(seul(2, 130), 4, /perpendiculaire 3, ce point est à 130 mm.*génératrice 3/)
  })
  test('courbe', () => {
    const c = (points: readonly Point[]) => [...jusqua(5), courbe(points)]
    const q = bord.points
    attendre(jusqua(5), 5, /reste à les relier/)
    attendre([...jusqua(5), ...q.slice(1).map((r, i) => segment(q[i]!, r))], 5, /pas une suite de traits droits/)
    attendre(c([...q.slice(0, 4), ...q.slice(5)]), 5, /perpendiculaire 5\./)
    attendre([...c(q.slice(0, 7)), courbe(q.slice(6))], 5, /une seule fois/)
    attendre(c([q[1]!, q[0]!, ...q.slice(2)]), 5, /revient en arrière/)
    attendre(
      c(q.map((r, k) => (k === 3 ? { x: r.x, y: q[2]!.y } : r))),
      5,
      /perpendiculaire 4, la courbe n’est pas à la hauteur/,
    )
    attendre(c(q.map((r, k) => (k === 3 ? { x: r.x, y: r.y + 0.3 } : r))), 5, /tout près des bons points/)
    const envers = q.map((r, k) => ({ x: r.x, y: A.y - H[(k + 6) % 12]! }))
    const longs = [0, 1, 2, 3, 4, 5, 6].map((k) =>
      segment({ x: 200, y: A.y - H[k]! }, { x: pied(12).x + 10, y: A.y - H[k]! }),
    )
    attendre(
      [...jusqua(3), ...montants.map((_, k) => montant(pied(k), 230)), ...longs, courbe(envers)],
      5,
      /la plus longue/,
    )
  })
})

describe('virole en biais : examen', () => {
  const etats = (traits: Trait[], calcul = '628,3') => corrigerBiais(traits, V, F.depart, calcul).map((c) => c.etat)
  const texte = (traits: Trait[], calcul = '628,3') =>
    corrigerBiais(traits, V, F.depart, calcul)
      .map((c) => c.message)
      .join(' | ')
  test('tout juste', () => expect(etats(developpe())).toEqual(['juste', 'juste', 'juste', 'juste']))
  test('feuille vide', () => expect(etats([], '')).toEqual(['a-revoir', 'a-revoir', 'non-evalue', 'non-evalue']))
  test('mauvais diamètre, bien reporté : la construction et la courbe restent justes', () => {
    const t = developpe(644)
    expect(etats(t, '644')).toEqual(['a-revoir', 'juste', 'a-revoir', 'juste'])
    expect(texte(t, '644')).toMatch(/Longueur 644\smm pour 628,3\smm.*13 hauteurs justes.*fidèle à votre calcul/)
  })
  test('joint sur la plus longue', () => {
    const t = developpe(L, [...H.slice(6), ...H.slice(1, 7)])
    expect(etats(t)).toEqual(['juste', 'juste', 'a-revoir', 'juste'])
    expect(texte(t)).toMatch(/joint demandé est sur la plus courte/)
  })
  test('sans courbe, ou avec une perpendiculaire en moins', () => {
    expect(etats(developpe(L, H, false))).toEqual(['juste', 'juste', 'juste', 'a-revoir'])
    const t = developpe()
    expect(etats(t.filter((_, i) => i !== 15))).toEqual(['juste', 'a-revoir', 'non-evalue', 'non-evalue'])
    expect(texte(t.filter((_, i) => i !== 15))).toMatch(/12 perpendiculaires sur 13/)
  })
  test('avec les lignes de rappel, la courbe choisit la hauteur jugée', () => {
    const q = bord.points.map((r, k) => (k === 3 ? { x: r.x, y: bord.points[2]!.y } : r))
    const t = [...jusqua(5), courbe(q)]
    const etatsT = etats(t)
    expect(etatsT).toEqual(['juste', 'juste', 'a-revoir', 'juste'])
    expect(texte(t)).toMatch(/12 hauteurs justes sur 13/)
  })
  test('la solution ferme le contour', () => {
    const [bas, gauche, c, droite] = solutionBiais(V, F.depart) as [
      { a: Point; b: Point },
      { b: Point },
      Courbe,
      { b: Point },
    ]
    expect(distance(gauche.b, c.points[0]!)).toBe(0)
    expect(distance(droite.b, c.points[12]!)).toBe(0)
    expect(distance(bas.a, A)).toBe(0)
  })
})
