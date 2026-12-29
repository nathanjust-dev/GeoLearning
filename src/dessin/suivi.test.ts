import { describe, expect, it } from 'vitest'
import { TOUR, arc, cercle, distance, segment, type Arc, type Point, type Segment } from '../geometrie/traits'
import { intersections } from '../geometrie/intersections'
import { bouts } from '../geometrie/prolonger'
import { verifierExercice } from '../niveaux/types'
import { FAMILLES } from '../traces/familles'
import type { Geste } from '../traces/plan'
import { creerPlan } from '../traces/registre'
import { exerciceDe } from '../traces/verification'
import { ARBRE_VIDE, ajouterLigne, ajouterPoint, ajusterArbre, supprimerLigne, type Arbre, type Genre } from './arbre'
import { coteDe } from './cotes'
import { droiteEntiere, traitFini } from './croquis'
import { coter, lier, reduire } from './modifier'
import { appuyer, appuyerEquerre, estLibre, type Suivi } from './suivi'

const TOUS = FAMILLES.flatMap((f) => f.traces.map((t) => ({ t, base: f.base, nom: t.id })))

function tracer(t: (typeof TOUS)[number]) {
  const p = creerPlan(t.t, t.base, 0)
  const donnes = p.points.map((q) => q.position)
  let a: Arbre = ARBRE_VIDE
  const libres: { numero: number; rayon: number; etape: number }[] = []
  p.etapes.forEach((e, etape) =>
    e.gestes.forEach((g: Geste) => {
      const en = (q: Point) => appuyer(a, q, p.donnes, donnes)
      const m = g.trait
      let suivi: Suivi
      if (m.type === 'arc') {
        const par = !g.libre && g.appuis.length === 2 ? en(g.appuis[1]!) : undefined
        suivi = { type: 'rond', centre: en(m.centre), par: par && !estLibre(par) ? par : undefined, bouts: [] }
        if (g.appuis.length === 3) suivi = { ...suivi, ecart: [en(g.appuis[1]!), en(g.appuis[2]!)] }
        if (m.etendue < TOUR)
          suivi = {
            ...suivi,
            bouts: bouts(m)
              .map(en)
              .filter((b) => !estLibre(b)),
          }
      } else if (m.type === 'segment') {
        const [x, y] = g.appuis.length >= 2 ? g.appuis : [m.a, m.b]
        suivi = { type: 'droit', de: en(x!), vers: en(y!) }
      } else suivi = { type: 'points', points: m.points.map(en) }
      a = ajouterLigne(a, [m], m.type === 'arc' ? 'rond' : m.type === 'segment' ? 'segment' : 'courbe', suivi)
      // Une corde à reporter n'est pas un choix de l'élève : la changer rend l'angle faux.
      if (g.libre && m.type === 'arc' && g.appuis.length < 3)
        libres.push({ numero: a.lignes.at(-1)!.numero, rayon: m.rayon, etape })
    }),
  )
  return { p, a, libres }
}

describe.each(TOUS)('$nom', (t) => {
  it('reste juste quand on change un rayon choisi par l’élève, puis quand on y revient', () => {
    const { p, a, libres } = tracer(t)
    const { etapes } = exerciceDe(p)
    const cle = (l: (typeof libres)[number]) => `${l.etape}/${l.rayon.toFixed(6)}`
    for (const c of new Set(libres.map(cle))) {
      // Les arcs tracés avec la même ouverture sont liés, comme l'élève peut le faire.
      const [premier, ...suite] = libres.filter((l) => cle(l) === c)
      const lies = suite.reduce((b, l) => lier(b, premier!.numero, l.numero, p.donnes), a)
      for (const k of [1.12, 0.93]) {
        const change = coter(lies, premier!.numero, premier!.rayon * k, p.donnes)
        expect(change.lignes.filter((l) => l.perdu)).toEqual([])
        expect(verifierExercice(etapes, change.traits).faites, `rayon × ${k}`).toBe(etapes.length)
        const retour = coter(change, premier!.numero, premier!.rayon, p.donnes)
        expect(verifierExercice(etapes, retour.traits).faites).toBe(etapes.length)
      }
    }
  })
})

describe('traits qui suivent leurs appuis', () => {
  const P = (x: number, y: number): Point => ({ x, y })
  const [A, B] = [P(100, 150), P(220, 150)]
  const AB = segment(A, B)
  const en = (a: Arbre, p: Point) => appuyer(a, p, [AB], [A, B])
  const poser = (a: Arbre, traits: Parameters<typeof ajouterLigne>[1], genre: Genre, suivi: Suivi) =>
    ajouterLigne(a, traits, genre, suivi)
  const rond = (a: Arbre, c: Point, r: number) => poser(a, [cercle(c, r)], 'rond', { type: 'rond', centre: en(a, c) })
  const croise = (r: number, sens = -1) => P(160, 150 + sens * Math.sqrt(r * r - 3600))
  const deux = lier(rond(rond(ARBRE_VIDE, A, 80), B, 80), 1, 2, [AB])
  const segmentDe = (a: Arbre, rang: number) => a.lignes[rang]!.morceaux[0] as Segment
  const proche = (p: Point, q: Point) => expect(distance(p, q)).toBeLessThan(1e-9)
  const [H, G] = [croise(80), croise(80, 1)]

  it('un segment, un cercle et un point posés sur un croisement le suivent', () => {
    let a = poser(deux, [segment(H, G)], 'segment', { type: 'droit', de: en(deux, H), vers: en(deux, G) })
    a = poser(a, [cercle(H, distance(H, A))], 'rond', { type: 'rond', centre: en(a, H), par: en(a, A) })
    a = ajouterPoint(a, P(160, 150), en(a, P(160, 150)))
    const c = coter(a, 2, 100, [AB])
    proche(segmentDe(c, 2).a, croise(100))
    proche(segmentDe(c, 2).b, croise(100, 1))
    const cercle3 = c.lignes[3]!.morceaux[0] as Arc
    proche(cercle3.centre, croise(100))
    expect(cercle3.rayon).toBeCloseTo(100, 9)
    proche(c.lignes[4]!.point!, P(160, 150))
    // Le petit chemin inverse redonne exactement le dessin de départ.
    proche(segmentDe(coter(c, 1, 80, [AB]), 2).a, H)
  })
  it('un croisement qui disparaît est signalé, puis retrouvé', () => {
    const a = poser(deux, [segment(H, G)], 'segment', { type: 'droit', de: en(deux, H), vers: en(deux, G) })
    const court = coter(a, 1, 40, [AB])
    expect(court.lignes.map((l) => !!l.perdu)).toEqual([false, false, true])
    proche(segmentDe(court, 2).a, H)
    const long = coter(court, 1, 90, [AB])
    expect(long.lignes[2]!.perdu).toBeUndefined()
    proche(segmentDe(long, 2).a, croise(90))
  })
  it('un trait qui dépasse un croisement garde son dépassement, une longueur tapée reste la même', () => {
    const bout = P(160, H.y - 30)
    const depasse = poser(deux, [segment(G, bout)], 'segment', { type: 'droit', de: en(deux, G), vers: en(deux, H) })
    proche(segmentDe(coter(depasse, 1, 100, [AB]), 2).b, P(160, croise(100).y - 30))
    const suivi: Suivi = { type: 'droit', de: en(deux, H), vers: en(deux, A), longueur: true }
    const u = segment(H, A)
    const fini = P(H.x + ((u.b.x - H.x) * 25) / 80, H.y + ((u.b.y - H.y) * 25) / 80)
    const tape = coter(poser(deux, traitFini(H, fini, 'fin', true), 'segment', suivi), 1, 100, [AB])
    expect(coteDe(tape.lignes[2]!)!.mm).toBeCloseTo(25, 9)
    proche(segmentDe(tape, 2).a, croise(100))
    expect(intersections(tape.lignes[2]!.morceaux[0]!, tape.lignes[2]!.morceaux[1]!)).toHaveLength(1)
  })
  it('une droite entière va toujours d’un bord à l’autre', () => {
    const d = droiteEntiere(A, H, 'fin', 420, 297)
    const suivi: Suivi = { type: 'droit', de: en(deux, A), vers: en(deux, H), cadre: [420, 297] }
    const c = coter(poser(deux, [d], 'droite', suivi), 1, 100, [AB])
    const attendue = droiteEntiere(A, croise(100), 'fin', 420, 297)
    proche(segmentDe(c, 2).a, attendue.a)
    proche(segmentDe(c, 2).b, attendue.b)
  })
  it('un trait d’équerre reste d’équerre', () => {
    let a = poser(deux, [segment(A, H)], 'segment', { type: 'droit', de: en(deux, A), vers: en(deux, H) })
    const base = segment(A, H)
    const n = distance(A, H)
    const fin = P(H.x - ((H.y - A.y) / n) * 50, H.y + ((H.x - A.x) / n) * 50)
    a = poser(a, [segment(H, fin)], 'equerre', {
      type: 'droit',
      de: en(a, H),
      vers: appuyerEquerre(a, H, fin, base, [AB]),
    })
    const c = coter(a, 1, 110, [AB])
    const [s, t] = [segmentDe(c, 2), segmentDe(c, 3)]
    proche(t.a, croise(110))
    expect((s.b.x - s.a.x) * (t.b.x - t.a.x) + (s.b.y - s.a.y) * (t.b.y - t.a.y)).toBeCloseTo(0, 9)
    expect(distance(t.a, t.b)).toBeCloseTo(50, 9)
    expect(Math.sign(t.b.x - t.a.x)).toBe(Math.sign(fin.x - H.x))
  })
  it('une ouverture reportée suit les deux points où elle a été prise', () => {
    const suivi: Suivi = { type: 'rond', centre: en(deux, A), ecart: [en(deux, H), en(deux, G)] }
    const a = poser(deux, [cercle(A, distance(H, G))], 'rond', suivi)
    const c = coter(a, 1, 100, [AB])
    expect(coteDe(c.lignes[2]!)!.mm).toBeCloseTo(160, 9)
    // Une cote changée à la main l'emporte.
    expect(coteDe(coter(coter(a, 3, 50, [AB]), 1, 100, [AB]).lignes[2]!)!.mm).toBe(50)
  })
  it('les traits ajustés et réduits suivent aussi', () => {
    const coupe = ajusterArbre(deux, P(20, 150), [AB], 3)!.arbre
    const c = coter(coupe, 1, 100, [AB])
    for (const t of c.lignes[0]!.morceaux) {
      expect(
        Math.min(...bouts(t).flatMap((p) => [croise(100), croise(100, 1)].map((q) => distance(p, q)))),
      ).toBeLessThan(1e-6)
    }
    const reduits = reduire(reduire(deux, H, [AB], 3), G, [AB], 3)
    const trait = poser(reduits, [segment(H, G)], 'segment', {
      type: 'droit',
      de: en(reduits, H),
      vers: en(reduits, G),
    })
    const r = coter(trait, 1, 110, [AB])
    proche(segmentDe(r, 2).a, croise(110))
    expect(intersections(r.lignes[0]!.morceaux[0]!, r.lignes[1]!.morceaux[0]!)).toHaveLength(1)
  })
  it('un arc trop court s’allonge pour garder le croisement qui sert d’appui', () => {
    const angle = Math.atan2(H.y - A.y, H.x - A.x)
    let a = poser(ARBRE_VIDE, [arc(A, 80, angle - 1.3, 1.4)], 'rond', { type: 'rond', centre: en(ARBRE_VIDE, A) })
    a = rond(a, B, 80)
    a = lier(a, 1, 2, [AB])
    a = poser(a, [segment(A, H)], 'segment', { type: 'droit', de: en(a, A), vers: en(a, H) })
    // Rayon plus court : le croisement descend et reste sur l'arc. Plus long : l'arc doit monter.
    for (const r of [65, 100]) {
      const c = coter(a, 1, r, [AB])
      expect(
        intersections(c.lignes[0]!.morceaux[0]!, c.lignes[1]!.morceaux[0]!).some((p) => distance(p, croise(r)) < 1e-6),
      ).toBe(true)
    }
  })
  it('un appui effacé laisse le trait où il est, sans le bloquer', () => {
    const a = poser(deux, [segment(H, A)], 'segment', { type: 'droit', de: en(deux, H), vers: en(deux, A) })
    const c = coter(supprimerLigne(a, 2), 1, 100, [AB])
    proche(segmentDe(c, 1).a, H)
    expect(c.lignes[1]!.perdu).toBeUndefined()
  })
  it('deux cotes liées restent égales quand la première suit un appui', () => {
    let a = poser(deux, [cercle(H, distance(H, G))], 'rond', { type: 'rond', centre: en(deux, H), par: en(deux, G) })
    a = lier(rond(a, B, 30), 3, 4, [AB])
    const c = coter(a, 1, 100, [AB])
    expect(coteDe(c.lignes[2]!)!.mm).toBeCloseTo(160, 9)
    expect(coteDe(c.lignes[3]!)!.mm).toBeCloseTo(160, 9)
  })
})
