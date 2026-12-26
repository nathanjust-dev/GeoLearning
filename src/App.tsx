import { Feuille, type Donnees } from './dessin/Feuille'
import { segment } from './geometrie/traits'

const A = { x: 150, y: 165 }
const B = { x: 270, y: 135 }

/** Feuille d'essai des gestes (étape 3), au format A3. Ce n'est pas encore un exercice. */
const ESSAI: Donnees = {
  largeur: 420,
  hauteur: 297,
  points: [
    { nom: 'A', position: A },
    { nom: 'B', position: B },
  ],
  traits: [segment(A, B)],
}

export function App() {
  return (
    <main>
      <header>
        <h1>GeoLearning</h1>
        <p>Feuille d’essai : prenez en main le compas et la règle. Rien n’est corrigé ici.</p>
      </header>
      <Feuille donnees={ESSAI} />
    </main>
  )
}
