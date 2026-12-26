import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from './App'

test("la page d'accueil s'affiche avec son titre", () => {
  expect(renderToString(<App />)).toContain('<h1>GeoLearning</h1>')
})
