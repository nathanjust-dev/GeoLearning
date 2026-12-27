import { useMemo, useState } from 'react'
import { distance, type Point } from '../geometrie/traits'
import { Exemple, type Scene } from '../niveaux/DemonstrationDroites'
import { Examen } from '../niveaux/Examen'
import { NiveauGeometrie, type Contenu } from '../niveaux/NiveauGeometrie'
import type { ProprietesExamen, ProprietesNiveau } from '../niveaux/types'
import type { Niveau } from '../parcours'
import { FEUILLE, insecables, type Plan } from './plan'
import { EXEMPLE, creerPlan, type Famille, type Trace } from './registre'
import { corrigerTrace, exerciceDe, reperesLe } from './verification'

function sceneDe(plan: Plan): Scene {
  return {
    donnees: plan.donnes,
    points: plan.points,
    etapes: plan.etapes.map((e) => e.gestes.map((g) => g.trait)),
    cadre: `0 0 ${FEUILLE.largeur} ${FEUILLE.hauteur}`,
  }
}

function Conclusion({ trace }: { trace: Trace }) {
  return (
    <>
      <p>{insecables(trace.retenir)}</p>
      <p className="source">
        Source : {insecables(trace.source)}.
        {trace.deduite && ' Méthode déduite de cette source, à confirmer par un professeur.'}
      </p>
    </>
  )
}

function contenuDe(trace: Trace, base: boolean): Contenu {
  return {
    titre: trace.nom,
    intro: insecables(trace.enonce),
    creer: (essai) => exerciceDe(creerPlan(trace, base, essai)),
    conclusion: <Conclusion trace={trace} />,
    recommencer: 'Recommencer avec une autre figure',
    Exemple: ({ etape }) => {
      const scene = useMemo(() => sceneDe(creerPlan(trace, base, EXEMPLE)), [])
      return <Exemple scene={scene} etape={etape} />
    },
    boutonExemple: 'Voir le geste sur une autre figure',
    outilsPieces: !base,
  }
}

function ExamenTrace({ trace, base, ...props }: ProprietesExamen & { trace: Trace; base: boolean }) {
  const [essai, setEssai] = useState(1)
  const plan = useMemo(() => creerPlan(trace, base, essai), [trace, base, essai])
  return (
    <Examen
      key={essai}
      {...props}
      titre={trace.nom}
      enonce={
        <>
          <p>{insecables(trace.enonce)}</p>
          {plan.precision && <p className="precision">{plan.precision}</p>}
          <p>Laissez vos constructions visibles et tracez le résultat en trait fort.</p>
        </>
      }
      donnees={plan.donnees}
      corriger={(traits) => corrigerTrace(plan, traits)}
      solution={() => plan.resultat}
      outilsPieces={!base}
      explication={
        <>
          <ol>
            {plan.etapes.map((e) => (
              <li key={e.titre}>
                {e.titre} : {e.methode}
              </li>
            ))}
          </ol>
          <Conclusion trace={trace} />
        </>
      }
      nouveau={() => setEssai((n) => n + 1)}
    />
  )
}

/** Image du menu, tirée de la construction : la figure de départ et le résultat seulement (D83). */
function vignetteDe(plan: Plan): Niveau['vignette'] {
  return { donnees: plan.donnes, resultat: plan.resultat }
}

/** Niveaux du menu, avec les deux modes. Seuls ceux de `indispensables` ouvrent les pièces (D101). */
export function niveauxDe(famille: Famille, indispensables: readonly string[] = []): Niveau[] {
  return famille.traces.map((trace) => {
    const contenu = contenuDe(trace, famille.base)
    return {
      id: trace.id,
      nom: trace.nom,
      description: trace.description,
      vignette: vignetteDe(creerPlan(trace, famille.base, 0)),
      indispensable: indispensables.includes(trace.id),
      Apprentissage: (props: ProprietesNiveau) => <NiveauGeometrie {...props} contenu={contenu} />,
      Examen: (props: ProprietesExamen) => <ExamenTrace {...props} trace={trace} base={famille.base} />,
    }
  })
}

/** Cadre qui contient toute la figure, aux proportions des vignettes. */
export function cadreDe({ donnees, resultat }: Exclude<Niveau['vignette'], string>): string {
  const points: Point[] = [...donnees, ...resultat].flatMap((t) => reperesLe(t, 6))
  const [x1, x2] = [Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x))]
  const [y1, y2] = [Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y))]
  const marge = 0.08 * distance({ x: x1, y: y1 }, { x: x2, y: y2 }) + 6
  return `${x1 - marge} ${y1 - marge} ${x2 - x1 + 2 * marge} ${y2 - y1 + 2 * marge}`
}
