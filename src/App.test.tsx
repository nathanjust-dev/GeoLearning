import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from './App'

test("l'application s'ouvre sur le niveau de la médiatrice", () => {
  const page = renderToString(<App />)
  expect(page).toContain('<h1>GeoLearning</h1>')
  expect(page).toContain('La médiatrice d’un segment')
})
