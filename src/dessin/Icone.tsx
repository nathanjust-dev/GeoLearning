/** Icônes originales, dessinées sur une grille de 24. */
const TRACES = {
  selection: 'M6 3l12 9-5.5 1L16 20l-3 1.3L9.7 14.5 6 18z',
  droite: 'M6 18L18 6M3 18.5h3v3H3zM18 2.5h3v3h-3z',
  cercle: 'M12 3a9 9 0 1 0 .01 0M10 12h4M12 10v4',
  arc: 'M5 17A13 13 0 0 1 18 5M2.5 17h3v3h-3zM18 3.5h3v3h-3zM16 17h4M18 15v4',
  perpendiculaire: 'M3 20h18M12 20V3M12 15h5v5',
  ajuster: 'M3 16h6M16 16h5M9 3v18M16 3v18M11 11l3 3M14 11l-3 3',
  mesurer: 'M3 5v14M21 5v14M3 12h18M7 9l-4 3 4 3M17 9l4 3-4 3',
  imposer: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  gomme: 'M8 20l-5-5L14 4l6 6L10 20zM8 9.5l6 6M10 20h10',
  main: 'M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3',
  fin: 'M4 20L20 4',
  fort: 'M4 20L20 4',
  annuler: 'M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12h-3',
  retablir: 'M16 4l5 5-5 5M21 9H10a6 6 0 0 0 0 12h3',
  plus: 'M10 3a7 7 0 1 0 .01 0M15 15l6 6M10 7v6M7 10h6',
  moins: 'M10 3a7 7 0 1 0 .01 0M15 15l6 6M7 10h6',
  tout: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z',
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
