import { useState, type FormEvent } from 'react'
import { lireNombre } from './calcul'
import type { Virole } from './virole'

/** Cote à relever, avec son nom et sa valeur. */
export interface CoteALire {
  cle: string
  nom: string
  valeur: number
}

export const cotesVirole = (v: Virole): CoteALire[] => [
  { cle: 'diametreExterieur', nom: 'Ø extérieur', valeur: v.diametreExterieur },
  { cle: 'epaisseur', nom: 'Épaisseur', valeur: v.epaisseur },
  { cle: 'hauteur', nom: 'Hauteur', valeur: v.hauteur },
]

const NOMBRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq']

/** L'élève relève lui-même les cotes sur les vues. */
export function LectureCotes({ cotes, termine }: { cotes: CoteALire[]; termine: () => void }) {
  const [saisies, setSaisies] = useState<Record<string, string>>({})
  const [erreur, setErreur] = useState<string | null>(null)

  function valider(e: FormEvent) {
    e.preventDefault()
    const message = controlerCotes(cotes, saisies)
    setErreur(message)
    if (!message) termine()
  }

  return (
    <form onSubmit={valider}>
      <p className="objectif">Relevez les {NOMBRES[cotes.length]} cotes sur les vues.</p>
      <div className="champs">
        {cotes.map(({ cle, nom }) => (
          <label key={cle}>
            <span>{nom}</span>
            <input
              inputMode="decimal"
              value={saisies[cle] ?? ''}
              onChange={(e) => {
                setSaisies({ ...saisies, [cle]: e.target.value })
                setErreur(null)
              }}
            />
            <span>mm</span>
          </label>
        ))}
      </div>
      <button className="principal">Valider les cotes</button>
      <div role="status">{erreur && <p className="erreur">{erreur}</p>}</div>
    </form>
  )
}

/** Message d'erreur, ou null si toutes les cotes sont justes. */
export function controlerCotes(cotes: readonly CoteALire[], saisies: Record<string, string>): string | null {
  const lues = cotes.map((c) => ({ ...c, lu: lireNombre(saisies[c.cle] ?? '') }))
  if (lues.some((c) => c.lu === null)) return `Écrivez les ${NOMBRES[cotes.length]} cotes, en millimètres.`
  const fausse = lues.find((c) => c.lu !== c.valeur)
  if (!fausse) return null
  const autre = cotes.find((c) => c.valeur === fausse.lu)
  if (autre) return `${fausse.nom} : vous avez écrit la cote « ${autre.nom} ». Que mesurent les flèches ?`
  const epaisseur = cotes.find((c) => c.cle === 'epaisseur')?.valeur ?? 0
  if (fausse.cle === 'diametreExterieur' && fausse.lu === fausse.valeur - 2 * epaisseur) {
    return 'Ø extérieur : c’est le diamètre intérieur. Relisez la cote marquée Ø.'
  }
  return `${fausse.nom} : ce n’est pas la valeur cotée. Relisez les vues.`
}
