import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from './App'
import { PARCOURS, niveauxPrets } from './parcours'

test("l'application s'ouvre sur le menu, avec tous les sous-modules", () => {
  const page = renderToString(<App />)
  expect(page).toContain('<h1>GeoLearning</h1>')
  for (const s of PARCOURS.flatMap((m) => m.sousModules)) expect(page).toContain(s.nom)
})

test('chaque niveau a sa propre clé de progression', () => {
  const ids = PARCOURS.flatMap((m) => m.sousModules.flatMap((s) => s.niveaux.map((n) => n.id)))
  expect(new Set(ids).size).toBe(ids.length)
  // Changer ces clés ferait perdre leur progression aux élèves.
  expect(ids).toEqual(expect.arrayContaining(['mediatrice', 'virole-droite']))
})

test('les modules obligatoires peuvent être réussis : ils ont un niveau indispensable prêt', () => {
  for (const m of PARCOURS.filter((x) => x.nom !== 'Tracés complexes')) expect(niveauxPrets(m).some((n) => n.indispensable)).toBe(true)
})
