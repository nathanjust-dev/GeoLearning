import { useState, type FormEvent } from 'react'
import { ChampCalcul } from '../calcul/ChampCalcul'
import { calculer, ecrireNombre, lireNombre } from '../calcul/calcul'
import { TOLERANCE, feuilleVirole, viroleDeDepart } from './developpeVirole'
import { Examen } from './Examen'
import { calculVirole, corrigerVirole, nomsVirole, solutionVirole } from './correction'
import type { ProprietesExamen } from './types'

export function ExamenVirole(props: ProprietesExamen) {
  const [essai, setEssai] = useState(1)
  return <Epreuve key={essai} {...props} essai={essai} nouveau={() => setEssai((n) => n + 1)} />
}

function Epreuve(props: ProprietesExamen & { essai: number; nouveau: () => void }) {
  const [{ virole, donnees, depart }] = useState(() => {
    const virole = viroleDeDepart(props.essai)
    return { virole, ...feuilleVirole(virole) }
  })
  const [calcul, setCalcul] = useState('')
  const [incomplet, setIncomplet] = useState(false)
  const [longueur, setLongueur] = useState<{ texte: string }>()

  /** Place le résultat dans la case « Longueur », sans dire s'il est juste. */
  function utiliser(e: FormEvent) {
    e.preventDefault()
    const n = lireNombre(calcul) ?? calculer(calcul)
    const valable = n !== null && n > 0
    setIncomplet(!valable)
    if (valable) setLongueur({ texte: ecrireNombre(n, 1) })
  }

  return (
    <Examen
      titre="la virole droite"
      enonce={
        <p>
          Tracez le développé de cette virole en tôle, à partir de A, sur la ligne donnée. Les vues sont à
          l’échelle, les cotes en millimètres. Tolérance : ± {TOLERANCE} mm. Le jeu de soudage est négligé.
          Laissez vos constructions visibles et repassez le contour en trait fort.
        </p>
      }
      donnees={donnees}
      outilsPieces
      longueurProposee={longueur}
      reponses={
        <form onSubmit={utiliser}>
          <h3>Longueur développée</h3>
          <p>Écrivez votre calcul. Il fait partie de la correction.</p>
          <ChampCalcul
            nom="Longueur développée"
            bouton="Utiliser"
            valeur={calcul}
            changer={(texte) => {
              setCalcul(texte)
              setIncomplet(false)
            }}
          />
          <div role="status">
            {incomplet && <p className="erreur">Ce calcul est incomplet : il ne donne pas de longueur.</p>}
            {!incomplet && longueur && <p>Placée dans la case « Longueur » : {longueur.texte} mm.</p>}
          </div>
        </form>
      }
      corriger={(traits) => corrigerVirole(traits, virole, depart, calcul)}
      solution={(traits) => solutionVirole(traits, virole, depart)}
      noms={(traits) => nomsVirole(traits, virole, depart)}
      explication={calculVirole(virole).map((ligne) => (
        <p key={ligne}>{ligne}</p>
      ))}
      signaler={props.signaler}
      rendu={props.rendu}
      nouveau={props.nouveau}
    />
  )
}
