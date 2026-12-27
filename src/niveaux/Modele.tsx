import { useRef } from 'react'
import { chemin } from '../dessin/TraitCrayon'
import type { Point, Trait } from '../geometrie/traits'
import { Vignette } from '../Vignette'
import { cadreDe } from '../traces/cadre'

/** Figure à obtenir, toujours tracée avec d'autres dimensions que celles de l'élève (décision D119). */
export interface FigureModele {
  donnees: readonly Trait[]
  points: readonly { nom: string; position: Point }[]
  resultat: readonly Trait[]
  /** Points à construire à chaque étape. Ils montrent quoi trouver, jamais comment. */
  reperes?: readonly (readonly Point[])[]
}

/**
 * Le résultat visé, visible pendant tout le tracé. Les traits de construction n'y sont pas : ils
 * donneraient la méthode. `etape` met en évidence ce que l'étape demande ; absente en examen.
 */
export function Modele({ modele, etape }: { modele: FigureModele | 'virole'; etape?: number }) {
  const grand = useRef<HTMLDialogElement>(null)
  const reperes = (modele !== 'virole' && etape !== undefined && modele.reperes?.[etape]) || []
  const image = (taille: number) =>
    modele === 'virole' ? <Vignette image="virole" /> : <Figure modele={modele} reperes={reperes} taille={taille} />
  const legende = (
    <>
      {modele === 'virole' ? 'Le tube, et son développé en orange.' : 'Résultat en orange.'}
      {reperes.length > 0 && (
        <>
          {' '}
          <span className="a-trouver">En vert : {reperes.length > 1 ? 'les points' : 'le point'} de cette étape.</span>
        </>
      )}{' '}
      {modele !== 'virole' && 'Vos dimensions sont différentes.'}
    </>
  )
  return (
    <figure className="modele">
      <button
        type="button"
        title="Agrandir"
        aria-label="Agrandir le modèle à obtenir"
        onClick={() => grand.current?.showModal()}
      >
        <strong>À obtenir</strong>
        {image(1)}
      </button>
      <figcaption>{legende}</figcaption>
      <dialog
        ref={grand}
        aria-label="Modèle à obtenir"
        // Échap ferme le modèle sans lâcher l'outil en cours.
        onKeyDown={(e) => e.stopPropagation()}
        onClick={() => grand.current?.close()}
      >
        <h3>À obtenir</h3>
        {image(0.55)}
        <p>{legende}</p>
        <button type="button" className="principal">
          Fermer
        </button>
      </dialog>
    </figure>
  )
}

function Figure({ modele, reperes, taille }: { modele: FigureModele; reperes: readonly Point[]; taille: number }) {
  const cadre = cadreDe(modele)
  const [x0, , l, h] = cadre.split(' ').map(Number) as [number, number, number, number]
  // Le cadre s'adapte à la figure : les noms et les repères gardent ainsi la même taille à l'écran.
  const u = (Math.max(l / 1.6, h) / 100) * taille
  return (
    <svg className="vignette vignette-figure" viewBox={cadre} role="img" aria-label="Figure de départ et résultat">
      <path className="depart" d={modele.donnees.map((t) => chemin(t, 1)).join('')} />
      <path className="resultat" pathLength={1} d={modele.resultat.map((t) => chemin(t, 1)).join('')} />
      {modele.points.map(({ nom, position: { x, y } }) => (
        <g key={nom} className="nom-modele">
          <circle cx={x} cy={y} r={1.4 * u} />
          <text
            x={x + (x > x0 + l / 2 ? 3 : -3) * u}
            y={y - 3 * u}
            fontSize={9 * u}
            textAnchor={x > x0 + l / 2 ? 'start' : 'end'}
          >
            {nom}
          </text>
        </g>
      ))}
      {reperes.map((p, i) => (
        <circle key={i} className="repere-modele" cx={p.x} cy={p.y} r={3.2 * u} />
      ))}
    </svg>
  )
}
