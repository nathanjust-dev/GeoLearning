import { memo } from 'react'
import type { Trait } from '../geometrie/traits'
import { chemin } from './mainLevee'

/** Deux passages de crayon légèrement différents donnent l'aspect d'un trait à la main. */
export const TraitCrayon = memo(function TraitCrayon({ trait, zoom }: { trait: Trait; zoom: number }) {
  return (
    <g className={`trait trait-${trait.crayon}`} data-type={trait.type}>
      <path d={chemin(trait, zoom, 1)} />
      <path d={chemin(trait, zoom, 2)} />
    </g>
  )
})
