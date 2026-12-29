import { useState, type FormEvent } from 'react'
import { ChampCalcul } from '../calcul/ChampCalcul'
import { calculer, ecrireNombre, lireNombre } from '../calcul/calcul'

/** Calcul de la longueur développée pendant un examen de virole. */
export function useCalculExamen() {
  const [texte, setTexte] = useState('')
  const [incomplet, setIncomplet] = useState(false)
  const [longueur, setLongueur] = useState<{ texte: string }>()
  return {
    texte,
    incomplet,
    longueur,
    changer(nouveau: string) {
      setTexte(nouveau)
      setIncomplet(false)
    },
    /** Place le résultat dans la case « Longueur », sans dire s'il est juste. */
    utiliser(e: FormEvent) {
      e.preventDefault()
      const n = lireNombre(texte) ?? calculer(texte)
      const valable = n !== null && n > 0
      setIncomplet(!valable)
      if (valable) setLongueur({ texte: ecrireNombre(n, 1) })
    },
  }
}

export function CalculExamen({ texte, incomplet, longueur, changer, utiliser }: ReturnType<typeof useCalculExamen>) {
  return (
    <form onSubmit={utiliser}>
      <h3>Longueur développée</h3>
      <p>Écrivez votre calcul. Il fait partie de la correction.</p>
      <ChampCalcul nom="Longueur développée" bouton="Utiliser" valeur={texte} changer={changer} />
      <div role="status">
        {incomplet && <p className="erreur">Ce calcul est incomplet : il ne donne pas de longueur.</p>}
        {!incomplet && longueur && <p>Placée dans la case « Longueur » : {longueur.texte} mm.</p>}
      </div>
    </form>
  )
}
