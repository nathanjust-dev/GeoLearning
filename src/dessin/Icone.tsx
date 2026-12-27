/** Icônes originales, dessinées sur une grille de 24. */
const TRACES = {
  selection: 'M6 3l12 9-5.5 1L16 20l-3 1.3L9.7 14.5 6 18z',
  compas: 'M12 3v3M12 6L6 21M12 6l6 15M8.5 15q3.5 2.6 7 0',
  regle: 'M2 16L16 2l6 6L8 22zM6 12l2 2M9 9l3 3M12 6l2 2',
  equerre: 'M4 3v17h17zM8 12.5V16h3.5',
  gomme: 'M8 20l-5-5L14 4l6 6L10 20zM8 9.5l6 6M10 20h10',
  main: 'M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3',
  fin: 'M4 20L20 4',
  fort: 'M4 20L20 4',
  libre: 'M12 3v3M12 6L7 18M12 6l5 12M3 21h18M3 21l3-2M3 21l3 2M21 21l-3-2M21 21l-3 2',
  reposer: 'M4 12a8 8 0 1 0 3-6.2M7 2v4h4',
  annuler: 'M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12h-3',
  retablir: 'M16 4l5 5-5 5M21 9H10a6 6 0 0 0 0 12h3',
  plus: 'M10 3a7 7 0 1 0 .01 0M15 15l6 6M10 7v6M7 10h6',
  moins: 'M10 3a7 7 0 1 0 .01 0M15 15l6 6M7 10h6',
  tout: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z',
  'longueur-compas': 'M9 2v3M9 5L4 16M9 5l5 11M3 21h12M3 19v4M15 19v4M19 5v8M16.5 7.5L19 5l2.5 2.5',
  'longueur-regle': 'M2 13h20v7H2zM6 13v3M10 13v3M14 13v3M18 13v3M14 10l-3-5h6z',
  verifier: 'M4 13l5 5L20 6',
  menu: 'M3 11L12 4l9 7M6 10v10h12V10',
  enonce: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  segment: 'M4 12h16',
  arc: 'M4 18A15 15 0 0 1 20 8',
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

/** Petit bouton de la barre d'outils. Son nom et son raccourci s'affichent au survol. */
export function BoutonIcone(props: {
  icone: NomIcone
  nom: string
  touche?: string
  actif?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  const { icone, nom, touche, actif, disabled, onClick } = props
  return (
    <button
      type="button"
      className="bouton-icone"
      aria-label={nom}
      aria-pressed={actif}
      data-bulle={touche ? `${nom} (${touche})` : nom}
      disabled={disabled}
      onClick={onClick}
    >
      <Icone nom={icone} />
    </button>
  )
}
