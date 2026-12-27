/** Icônes originales, dessinées sur une grille de 24. */
const TRACES = {
  selection: 'M6 3l12 9-5.5 1L16 20l-3 1.3L9.7 14.5 6 18z',
  point: 'M12 3v18M3 12h18M12 8.5a3.5 3.5 0 1 0 .01 0',
  segment: 'M6 18L18 6M3 18.5h3v3H3zM18 2.5h3v3h-3z',
  droite: 'M2 22L22 2M6.5 14.5h3v3h-3zM14.5 6.5h3v3h-3z',
  cercle: 'M12 3a9 9 0 1 0 .01 0M10 12h4M12 10v4',
  arc: 'M5 17A13 13 0 0 1 18 5M2.5 17h3v3h-3zM18 3.5h3v3h-3zM16 17h4M18 15v4',
  perpendiculaire: 'M3 20h18M12 20V3M12 15h5v5',
  courbe: 'M3 18C7 4 11 4 13 11S18 20 21 6M2 17h3v3H2zM11.500 10h3v3h-3zM19.500 4h3v3h-3z',
  ajuster: 'M3 16h6M16 16h5M9 3v18M16 3v18M11 11l3 3M14 11l-3 3',
  mesurer: 'M3 5v14M21 5v14M3 12h18M7 9l-4 3 4 3M17 9l4 3-4 3',
  coter: 'M4 20V9M20 20V9M4 12h16M7 10l-3 2 3 2M17 10l3 2-3 2M9 6h6M12 3v6',
  lier: 'M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3M8.500 12h7',
  reduire: 'M7 3q4 9 11 14M17 3Q13 12 6 17M4 21h2M9 21h2M14 21h2M19 21h1',
  imposer: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  prolonger: 'M2 12h15M13 8l4 4-4 4M21 4v16',
  effacer: 'M5 5l14 14M19 5L5 19',
  angle: 'M4 20L17 4M4 20h17M14 20a10 10 0 0 0-3.7-7.8',
  main: 'M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3',
  fin: 'M4 20L20 4',
  fort: 'M4 20L20 4',
  axe: 'M3 21L10 14M12 12l.5-.5M14.500 9.500L21 3',
  annuler: 'M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12h-3',
  retablir: 'M16 4l5 5-5 5M21 9H10a6 6 0 0 0 0 12h3',
  plus: 'M10 3a7 7 0 1 0 .01 0M15 15l6 6M10 7v6M7 10h6',
  moins: 'M10 3a7 7 0 1 0 .01 0M15 15l6 6M7 10h6',
  tout: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z',
  plein: 'M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  replier: 'M9 5l7 7-7 7',
  arbre: 'M4 4h6v4H4zM13 10h7v4h-7zM13 17h7v4h-7zM7 8v11h6M7 12h6',
  verifier: 'M4 13l5 5L20 6',
  menu: 'M3 11L12 4l9 7M6 10v10h12V10',
  enonce: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  oeil: 'M2 12q10-13 20 0q-10 13-20 0M12 9a3 3 0 1 0 .01 0',
  'oeil-ferme': 'M2 11q10 9 20 0M6 14.5L4 17M12 16v3M18 14.5L20 17',
} as const

export type NomIcone = keyof typeof TRACES

export function Icone({ nom }: { nom: NomIcone }) {
  return (
    <svg className={`icone icone-${nom}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRACES[nom]} />
    </svg>
  )
}

/** Bouton de la barre d'outils : icône, nom court écrit dessous, et rôle expliqué au survol (D108). */
export function BoutonIcone(props: {
  icone: NomIcone
  nom: string
  /** Nom court, toujours visible. Sans lui, le bouton n'a que son icône. */
  court?: string
  aide?: string
  touche?: string
  actif?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  const { icone, nom, court, aide, touche, actif, disabled, onClick } = props
  return (
    <button
      type="button"
      className={court ? 'bouton-icone bouton-nomme' : 'bouton-icone'}
      aria-label={nom}
      aria-pressed={actif}
      data-bulle={[touche ? `${nom} (${touche})` : nom, aide].filter(Boolean).join('\n')}
      disabled={disabled}
      onClick={onClick}
    >
      <Icone nom={icone} />
      {court && <span>{court}</span>}
    </button>
  )
}
