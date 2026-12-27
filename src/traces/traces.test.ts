import { describe, expect, it } from 'vitest'
import { toutesIntersections } from '../geometrie/intersections'
import { distance, type Point, type Trait } from '../geometrie/traits'
import { verifierExercice } from '../niveaux/types'
import { FAMILLES } from './familles'
import { dansFeuille, type Plan } from './plan'
import { EXEMPLE, creerPlan } from './registre'
import { corrigerTrace, exerciceDe, reperesLe } from './verification'

const TOUS = FAMILLES.flatMap((f) => f.traces.map((t) => ({ t, base: f.base, nom: t.id })))
const ESSAIS = [0, EXEMPLE, ...Array.from({ length: 25 }, (_, i) => i + 1)]
const tous = (p: Plan) => p.etapes.flatMap((e) => e.gestes.map((g) => g.trait))
const proche = (p: Point, points: readonly Point[], e = 1e-4) => points.some((q) => distance(p, q) <= e)

describe('Catalogue', () => {
  it('compte plus de 50 tracés complexes, avec des clés uniques et une source', () => {
    expect(FAMILLES.filter((f) => !f.base).flatMap((f) => f.traces).length).toBeGreaterThanOrEqual(50)
    expect(new Set(TOUS.map((x) => x.nom)).size).toBe(TOUS.length)
    for (const { t } of TOUS) expect(t.source, t.id).not.toBe('')
  })
})

describe.each(TOUS)('$nom', ({ t, base }) => {
  it('ne s’appuie que sur des points donnés ou construits, et tient dans la feuille', () => {
    for (const essai of ESSAIS) {
      const p = creerPlan(t, base, essai)
      const faits: Trait[] = [...p.donnes]
      const donnes = p.points.map((q) => q.position)
      p.etapes.forEach((e, i) => {
        e.gestes.forEach((g, j) => {
          const points = [...donnes, ...toutesIntersections(faits)]
          const libres = g.libre && g.trait.type === 'segment'
          if (!libres) {
            const appuis = g.libre ? g.appuis.slice(0, 1) : g.appuis
            appuis.forEach((a, k) =>
              expect(
                proche(a, points),
                `essai ${essai}, étape ${i + 1}, geste ${j + 1}, appui ${k + 1} : ${JSON.stringify(a)}`,
              ).toBe(true),
            )
          }
          for (const q of g.appuis)
            expect(
              dansFeuille(q),
              `essai ${essai}, étape ${i + 1}, geste ${j + 1} hors feuille : ${JSON.stringify(q)}`,
            ).toBe(true)
          if (g.trait.type === 'segment')
            for (const q of [g.trait.a, g.trait.b])
              expect(dansFeuille(q), `essai ${essai}, étape ${i + 1}, geste ${j + 1}, bout hors feuille`).toBe(true)
          faits.push(g.trait)
        })
        for (const x of e.exigences)
          if (x.type === 'point') expect(dansFeuille(x.point), `essai ${essai}, étape ${i + 1}`).toBe(true)
      })
      for (const q of [...donnes, ...p.resultat.flatMap((r) => reperesLe(r))])
        expect(dansFeuille(q), `essai ${essai} ${JSON.stringify(q)}`).toBe(true)
    }
  })

  it('valide la construction étape par étape, et refuse un dessin incomplet', () => {
    for (const essai of ESSAIS.slice(0, 12)) {
      const p = creerPlan(t, base, essai)
      const { etapes } = exerciceDe(p)
      expect(verifierExercice(etapes, []).faites).toBe(0)
      const faits: Trait[] = []
      p.etapes.forEach((e, i) => {
        faits.push(...e.gestes.map((g) => g.trait))
        const bilan = verifierExercice(etapes, faits)
        expect(bilan.erreur && i + 1 > bilan.faites ? bilan.erreur.message : '', `essai ${essai}, étape ${i + 1}`).toBe(
          '',
        )
        // Certaines cotes placent d'avance un point de l'étape suivante : l'ellipse 96 × 64, par exemple.
        if (essai === 0) expect(bilan.faites).toBe(i + 1)
        else expect(bilan.faites).toBeGreaterThan(i)
      })
      expect(corrigerTrace(p, tous(p)).every((c) => c.etat === 'juste')).toBe(true)
      expect(corrigerTrace(p, []).some((c) => c.etat === 'juste')).toBe(false)
    }
  })

  it('accepte un tracé fait entièrement au trait fin (D118)', () => {
    const p = creerPlan(t, base, 0)
    const fins = tous(p).map((g): Trait => ({ ...g, crayon: 'fin' }))
    expect(verifierExercice(exerciceDe(p).etapes, fins).faites).toBe(p.etapes.length)
    expect(corrigerTrace(p, fins).every((c) => c.etat === 'juste')).toBe(true)
  })

  it('refuse un tracé décalé de moins d’un demi-millimètre', () => {
    const p = creerPlan(t, base, 0)
    const decale = tous(p).map((g): Trait => {
      const d = (q: Point) => ({ x: q.x + 0.4, y: q.y + 0.25 })
      if (g.type === 'segment') return { ...g, a: d(g.a), b: d(g.b) }
      return g.type === 'arc' ? { ...g, centre: d(g.centre) } : { ...g, points: g.points.map(d) }
    })
    expect(corrigerTrace(p, decale).every((c) => c.etat === 'juste')).toBe(false)
  })
})
