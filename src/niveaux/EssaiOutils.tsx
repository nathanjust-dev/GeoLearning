import { useState } from 'react'
import { CalculVirole, type Aide } from '../calcul/CalculVirole'
import { ecrireNombre } from '../calcul/calcul'
import { longueurDeveloppee, type Virole } from '../calcul/virole'
import { Feuille, type Donnees } from '../dessin/Feuille'
import { useDessin } from '../dessin/useDessin'
import { segment } from '../geometrie/traits'

const VIROLE: Virole = { diametreExterieur: 205, epaisseur: 5, hauteur: 150 }

/** Essai des outils des pièces (étape 5). Le tracé n'est pas corrigé ici. */
const FEUILLE: Donnees = {
  largeur: 800,
  hauteur: 420,
  points: [{ nom: 'A', position: { x: 80, y: 300 } }],
  traits: [segment({ x: 40, y: 300 }, { x: 760, y: 300 })],
}

const AIDES: { aide: Aide; nom: string }[] = [
  { aide: 'expliquee', nom: 'Formule expliquée' },
  { aide: 'a-completer', nom: 'Formule à compléter' },
  { aide: 'seul', nom: 'Sans aide' },
]

export function EssaiOutils() {
  const dessin = useDessin()
  const [longueur, setLongueur] = useState<string>()
  const [aide, setAide] = useState<Aide>('expliquee')
  return (
    <div className="niveau">
      <aside className="panneau">
        <h2>Essai des outils des pièces</h2>
        <p>
          Virole droite : Ø extérieur {VIROLE.diametreExterieur}, épaisseur {VIROLE.epaisseur}, hauteur{' '}
          {VIROLE.hauteur} (mm). Seul le calcul est vérifié ici.
        </p>
        <p>
          <label>
            Aide{' '}
            <select value={aide} onChange={(e) => setAide(e.target.value as Aide)}>
              {AIDES.map((a) => (
                <option key={a.aide} value={a.aide}>
                  {a.nom}
                </option>
              ))}
            </select>
          </label>
        </p>
        <CalculVirole
          key={aide}
          virole={VIROLE}
          aide={aide}
          termine={() => setLongueur(ecrireNombre(longueurDeveloppee(VIROLE), 1))}
        />
      </aside>
      <Feuille donnees={FEUILLE} dessin={dessin} outilsPieces longueurProposee={longueur} />
    </div>
  )
}
