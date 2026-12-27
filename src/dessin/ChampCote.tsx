import { useEffect, useRef, useState } from 'react'
import { lireCote, type Valeurs } from '../calcul/calcul'

/**
 * Case d'une cote à changer : un nombre, ou un calcul comme « RO − RQ » (décisions D122 et D125).
 * `null` quand l'élève abandonne ou ne change rien.
 */
export function ChampCote(props: { nom: string; mm: number; valeurs: Valeurs; valider: (mm: number | null) => void }) {
  const { nom, mm, valeurs, valider } = props
  const depart = mm.toLocaleString('fr-FR', { maximumFractionDigits: 3, useGrouping: false })
  const [texte, setTexte] = useState(depart)
  const champ = useRef<HTMLInputElement>(null)
  const fini = useRef(false)
  useEffect(() => champ.current?.select(), [])
  const lue = lireCote(texte, valeurs)
  const calcul = lue !== null && !/^[\d\s.,]+$/.test(texte.trim())
  const finir = (valeur: number | null) => {
    if (fini.current) return
    fini.current = true
    valider(texte === depart ? null : valeur)
  }
  return (
    <span className="champ-cote">
      <input
        ref={champ}
        aria-label={nom}
        aria-invalid={lue === null}
        autoComplete="off"
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        onBlur={() => finir(lue)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') finir(null)
          else if (e.key === 'Enter' && lue !== null) finir(lue)
          e.stopPropagation()
        }}
      />
      {calcul && <output>= {lue.toLocaleString('fr-FR', { maximumFractionDigits: 2, useGrouping: false })} mm</output>}
    </span>
  )
}
