import type { Point } from '../geometrie/traits'

/** Passage de la feuille (mm) à l'écran (pixels) : ecran = feuille × zoom + décalage. */
export interface Vue {
  zoom: number
  dx: number
  dy: number
}

export const ZOOM_MIN = 0.2
export const ZOOM_MAX = 40

export function versEcran(vue: Vue, p: Point): Point {
  return { x: p.x * vue.zoom + vue.dx, y: p.y * vue.zoom + vue.dy }
}

export function versFeuille(vue: Vue, p: Point): Point {
  return { x: (p.x - vue.dx) / vue.zoom, y: (p.y - vue.dy) / vue.zoom }
}

/** Zoome en gardant sous le curseur le même endroit de la feuille. */
export function zoomer(vue: Vue, curseur: Point, facteur: number): Vue {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, vue.zoom * facteur))
  const fixe = versFeuille(vue, curseur)
  return { zoom, dx: curseur.x - fixe.x * zoom, dy: curseur.y - fixe.y * zoom }
}

/** Affiche toute la feuille, centrée. */
export function toutVoir(
  feuille: { largeur: number; hauteur: number },
  ecran: { largeur: number; hauteur: number },
  marge = 24,
): Vue {
  const zoom = Math.min(
    ZOOM_MAX,
    Math.max(
      ZOOM_MIN,
      Math.min(
        (ecran.largeur - 2 * marge) / feuille.largeur,
        (ecran.hauteur - 2 * marge) / feuille.hauteur,
      ),
    ),
  )
  return {
    zoom,
    dx: (ecran.largeur - feuille.largeur * zoom) / 2,
    dy: (ecran.hauteur - feuille.hauteur * zoom) / 2,
  }
}
