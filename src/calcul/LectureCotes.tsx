import { useState, type FormEvent } from 'react'
import { lireNombre } from './calcul'
import type { Virole } from './virole'

const CHAMPS = [
  { cle: 'diametreExterieur', nom: 'Ø extérieur' },
  { cle: 'epaisseur', nom: 'Épaisseur' },
  { cle: 'hauteur', nom: 'Hauteur' },
] as const

/** L'élève relève lui-même les cotes sur les vues. */
export function LectureCotes({ virole, termine }: { virole: Virole; termine: () => void }) {
  const [saisies, setSaisies] = useState<Record<string, string>>({})
  const [erreur, setErreur] = useState<string | null>(null)

  function valider(e: FormEvent) {
    e.preventDefault()
    const message = controlerCotes(virole, saisies)
    setErreur(message)
    if (!message) termine()
  }

  return (
    <form onSubmit={valider}>
      <p className="objectif">Relevez les trois cotes sur les vues.</p>
      <div className="champs">
        {CHAMPS.map(({ cle, nom }) => (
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

/** Message d'erreur, ou null si les trois cotes sont justes. */
export function controlerCotes(virole: Virole, saisies: Record<string, string>): string | null {
  const lues = CHAMPS.map((c) => ({ ...c, lu: lireNombre(saisies[c.cle] ?? '') }))
  if (lues.some((c) => c.lu === null)) return 'Écrivez les trois cotes, en millimètres.'
  const fausse = lues.find((c) => c.lu !== virole[c.cle])
  if (!fausse) return null
  const autre = CHAMPS.find((c) => virole[c.cle] === fausse.lu)
  if (autre) return `${fausse.nom} : vous avez écrit la cote « ${autre.nom} ». Que mesurent les flèches ?`
  if (fausse.cle === 'diametreExterieur' && fausse.lu === virole.diametreExterieur - 2 * virole.epaisseur) {
    return 'Ø extérieur : c’est le diamètre intérieur. Relisez la cote au-dessus de la vue de face.'
  }
  return `${fausse.nom} : ce n’est pas la valeur cotée. Relisez les vues.`
}
