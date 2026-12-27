import { memo } from 'react'
import { TOUR, morceauxCourbe, type Trait } from '../geometrie/traits'

/** Trait net, à sa position exacte (décision D52). */
export const TraitCrayon = memo(function TraitCrayon({ trait, zoom }: { trait: Trait; zoom: number }) {
  return <path className={`trait trait-${trait.crayon}`} d={chemin(trait, zoom)} />
})

/** Tracé SVG du trait, en pixels, avant décalage de la vue. */
export function chemin(trait: Trait, zoom: number): string {
  if (trait.type === 'segment') {
    return `M${trait.a.x * zoom} ${trait.a.y * zoom}L${trait.b.x * zoom} ${trait.b.y * zoom}`
  }
  if (trait.type === 'courbe') {
    const e = (p: { x: number; y: number }) => `${p.x * zoom} ${p.y * zoom}`
    return morceauxCourbe(trait)
      .map(([a, u, v, b], i) => `${i ? '' : `M${e(a)}`}C${e(u)} ${e(v)} ${e(b)}`)
      .join('')
  }
  const r = trait.rayon * zoom
  const point = (angle: number) =>
    `${trait.centre.x * zoom + r * Math.cos(angle)} ${trait.centre.y * zoom + r * Math.sin(angle)}`
  // SVG ne sait pas tracer un cercle entier en un seul arc : on le fait toujours en deux.
  const milieu = trait.debut + trait.etendue / 2
  const fin = trait.etendue >= TOUR ? trait.debut : trait.debut + trait.etendue
  return `M${point(trait.debut)}A${r} ${r} 0 0 1 ${point(milieu)}A${r} ${r} 0 0 1 ${point(fin)}`
}
