import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Valeurs } from '../calcul/calcul'
import { modifierLigne, nommerLigne, estCercle, reprendre, type Arbre, type Genre } from './arbre'
import { ChampCote } from './ChampCote'
import { coteDe, nomCote } from './cotes'
import { Icone, type NomIcone } from './Icone'

const ICONES: Record<Genre, NomIcone> = {
  segment: 'segment',
  droite: 'droite',
  equerre: 'perpendiculaire',
  rond: 'arc',
  courbe: 'courbe',
  point: 'point',
}

const APPUI_PERDU =
  'Avec la nouvelle cote, ce trait n’a plus son appui : le croisement dont il partait n’existe plus. Il reste à son ancienne place. Changez la cote ou annulez.'

/** Arbre de construction : un geste par ligne, et la barre de reprise (décision D88). */
export function VoletArbre(props: {
  arbre: Arbre
  changer: (arbre: Arbre) => void
  choisi: number | null
  choisir: (numero: number | null) => void
  survoler: (numero: number | null) => void
  /** Ligne dont on écrit le nom. */
  renomme: number | null
  renommer: (numero: number | null) => void
  ouvrirMenu: (numero: number, x: number, y: number) => void
  neutre: boolean
  /** Écrit le nom de chaque cote, pour s'en servir dans un calcul. */
  nomsCotes: boolean
  valeurs: Valeurs
  coter: (numero: number, mm: number) => void
  delier: (numero: number) => void
  verrouille: boolean
  replier: () => void
}) {
  const { arbre, changer, choisi, choisir, survoler, renomme, renommer, verrouille } = props
  const liste = useRef<HTMLUListElement>(null)
  /** Position de la barre pendant qu'on la fait glisser. */
  const [glisse, setGlisse] = useState<number | null>(null)
  /** Ligne dont on change la cote. */
  const [cotee, setCotee] = useState<number | null>(null)
  const reprise = glisse ?? arbre.reprise

  function glisser(e: PointerEvent) {
    if (glisse === null) return
    const lignes = [...liste.current!.querySelectorAll('[data-ligne]')]
    setGlisse(
      lignes.filter((l) => {
        const cadre = l.getBoundingClientRect()
        return e.clientY > cadre.top + cadre.height / 2
      }).length,
    )
  }

  function clavierBarre(e: KeyboardEvent) {
    const pas = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!pas) return
    e.preventDefault()
    changer(reprendre(arbre, arbre.reprise + pas))
  }

  const barre = !verrouille && arbre.lignes.length > 0 && (
    <li
      key="reprise"
      className="reprise"
      role="slider"
      tabIndex={0}
      aria-label="Barre de reprise"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={arbre.lignes.length}
      aria-valuenow={reprise}
      title="Glissez cette barre vers le haut pour reprendre à une étape antérieure"
      onKeyDown={clavierBarre}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setGlisse(arbre.reprise)
      }}
      onPointerMove={glisser}
      onPointerUp={() => {
        if (glisse !== null) changer(reprendre(arbre, glisse))
        setGlisse(null)
      }}
      onPointerCancel={() => setGlisse(null)}
    />
  )

  return (
    <aside className="volet-arbre" aria-label="Arbre de construction">
      <button
        type="button"
        className="replier"
        aria-label="Replier l’arbre"
        title="Replier l’arbre"
        onClick={props.replier}
      >
        <Icone nom="replier" />
      </button>
      <h3>Arbre de construction</h3>
      <ul ref={liste} onPointerLeave={() => survoler(null)}>
        <li className="ligne-arbre fixe">
          <Icone nom="enonce" />
          <span>Énoncé</span>
        </li>
        {/* La barre reste dans la même liste que les lignes : sinon, elle serait recréée en plein geste. */}
        {[...arbre.lignes, null].flatMap((l, i) => {
          if (!l) return i === reprise ? [barre] : []
          const nom = nommerLigne(l, props.neutre)
          const cote = coteDe(l)
          const liees = arbre.lignes.filter((m) => m !== l && l.lien !== undefined && m.lien === l.lien)
          const lienChoisi = l.lien !== undefined && arbre.lignes.some((m) => m.numero === choisi && m.lien === l.lien)
          const ligne = (
            <li
              key={l.numero}
              data-ligne={l.numero}
              className={[
                'ligne-arbre',
                l.numero === choisi && 'choisie',
                l.numero !== choisi && lienChoisi && 'liee',
                i >= reprise && 'en-attente',
                l.cachee && 'cachee',
              ]
                .filter(Boolean)
                .join(' ')}
              onPointerEnter={() => survoler(l.numero)}
              onContextMenu={(e) => {
                e.preventDefault()
                if (!verrouille) props.ouvrirMenu(l.numero, e.clientX, e.clientY)
              }}
            >
              <Icone nom={estCercle(l) ? 'cercle' : ICONES[l.genre]} />
              {renomme === l.numero ? (
                <ChampNom
                  nom={nom}
                  valider={(texte) => {
                    renommer(null)
                    if (texte !== null && texte !== nom) {
                      changer(modifierLigne(arbre, l.numero, { nom: texte || undefined }))
                    }
                  }}
                />
              ) : (
                <button
                  className="nom"
                  aria-pressed={l.numero === choisi}
                  onClick={() => choisir(l.numero === choisi ? null : l.numero)}
                  onDoubleClick={() => !verrouille && renommer(l.numero)}
                >
                  {nom}
                </button>
              )}
              {l.perdu && (
                <span className="alerte-appui" role="img" aria-label="Appui perdu" title={APPUI_PERDU}>
                  !
                </span>
              )}
              {cote && renomme !== l.numero && cotee === l.numero && (
                <ChampCote
                  nom={`Cote de ${nom}`}
                  mm={cote.mm}
                  valeurs={props.valeurs}
                  valider={(mm) => {
                    setCotee(null)
                    if (mm !== null) props.coter(l.numero, mm)
                  }}
                />
              )}
              {cote && renomme !== l.numero && cotee !== l.numero && (
                <button
                  className="cote-ligne"
                  aria-label={`Changer la cote de ${nom}`}
                  title={cote.sorte === 'R' ? 'Rayon : cliquez pour le changer' : 'Longueur : cliquez pour la changer'}
                  disabled={verrouille}
                  onClick={() => setCotee(l.numero)}
                >
                  {props.nomsCotes ? `${nomCote(l)} = ` : `${cote.sorte} `}
                  {cote.mm.toLocaleString('fr-FR', { maximumFractionDigits: 1, useGrouping: false })}
                </button>
              )}
              {liees.length > 0 && (
                <button
                  className="lien"
                  aria-label={`Délier ${nom}`}
                  title={`Même cote que ${liees.map((m) => nommerLigne(m, props.neutre)).join(', ')}. Cliquez pour délier.`}
                  disabled={verrouille}
                  onClick={() => props.delier(l.numero)}
                >
                  <Icone nom="lier" />
                </button>
              )}
              {!verrouille && (
                <button
                  className="oeil"
                  aria-label={`${l.cachee ? 'Montrer' : 'Cacher'} ${nom}`}
                  title={l.cachee ? 'Montrer' : 'Cacher'}
                  onClick={() => changer(modifierLigne(arbre, l.numero, { cachee: !l.cachee }))}
                >
                  <Icone nom={l.cachee ? 'oeil-ferme' : 'oeil'} />
                </button>
              )}
            </li>
          )
          return i === reprise ? [barre, ligne] : [ligne]
        })}
      </ul>
      {arbre.lignes.length === 0 && <p>Vos traits apparaîtront ici, dans l’ordre où vous les tracez.</p>}
      {arbre.lignes.some((l) => l.perdu) && (
        <p className="appui-perdu">
          <strong>!</strong> {APPUI_PERDU}
        </p>
      )}
      {reprise < arbre.lignes.length && (
        <p>Les traits sous la barre sont en attente : ils ne comptent pas dans la vérification.</p>
      )}
    </aside>
  )
}

/** `null` quand l'élève abandonne avec Échap. */
function ChampNom({ nom, valider }: { nom: string; valider: (texte: string | null) => void }) {
  const champ = useRef<HTMLInputElement>(null)
  const fini = useRef(false)
  useEffect(() => champ.current?.select(), [])
  const finir = (texte: string | null) => {
    if (fini.current) return
    fini.current = true
    valider(texte)
  }
  return (
    <input
      ref={champ}
      aria-label="Nom du trait"
      defaultValue={nom}
      maxLength={40}
      onBlur={(e) => finir(e.target.value.trim())}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finir(e.currentTarget.value.trim())
        else if (e.key === 'Escape') finir(null)
        else return
        e.stopPropagation()
      }}
    />
  )
}
