import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from './App'
import { PARCOURS } from './parcours'

test("l'application s'ouvre sur le menu, avec tous les niveaux", () => {
  const page = renderToString(<App />)
  expect(page).toContain('<h1>GeoLearning</h1>')
  for (const n of PARCOURS.flatMap((b) => b.niveaux)) expect(page).toContain(n.nom)
})

test('chaque niveau a sa propre clé de progression', () => {
  const ids = PARCOURS.flatMap((b) => b.niveaux.map((n) => n.id))
  expect(new Set(ids).size).toBe(ids.length)
  // Changer ces clés ferait perdre leur progression aux élèves.
  expect(ids).toEqual(expect.arrayContaining(['mediatrice', 'virole-droite']))
})
