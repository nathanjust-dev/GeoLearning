import type { Trait } from '../geometrie/traits'

/**
 * Aspect « tracé à la main » (décision D10). Le tremblement reste sous un pixel et ne
 * concerne que l'affichage : les calculs utilisent toujours le trait exact.
 */
const PAS = 6
const POINTS_MAX = 1500

function alea(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return (s - Math.floor(s)) * 2 - 1
}

function bruit(x: number, graine: number): number {
  const i = Math.floor(x)
  const f = x - i
  const doux = f * f * (3 - 2 * f)
  return alea(i + graine) * (1 - doux) + alea(i + 1 + graine) * doux
}

/** Écart en pixels, compris entre -0,9 et 0,9. */
export function tremblement(s: number, graine: number): number {
  return 0.65 * bruit(s / 38, graine) + 0.25 * bruit(s / 9, graine + 57)
}

/**
 * Tracé SVG du trait, en pixels, avant décalage de la vue. Le tremblement dépend de la
 * position sur la droite ou le cercle : prolonger un trait ne modifie pas ce qui est tracé.
 */
export function chemin(trait: Trait, zoom: number, passage: number): string {
  const points: string[] = []
  const ajouter = (x: number, y: number) => points.push(`${x.toFixed(2)} ${y.toFixed(2)}`)

  if (trait.type === 'segment') {
    let { a, b } = trait
    if (a.x > b.x || (a.x === b.x && a.y > b.y)) [a, b] = [b, a]
    const longueur = Math.hypot(b.x - a.x, b.y - a.y)
    const ux = (b.x - a.x) / longueur
    const uy = (b.y - a.y) / longueur
    const depart = (a.x * ux + a.y * uy) * zoom
    const graine = Math.round((a.y * ux - a.x * uy) * 10) + 1000 * passage
    const n = nombreDePas(longueur * zoom)
    for (let i = 0; i <= n; i++) {
      const s = (longueur * zoom * i) / n
      const t = tremblement(depart + s, graine)
      ajouter(a.x * zoom + s * ux - t * uy, a.y * zoom + s * uy + t * ux)
    }
  } else {
    const rayon = trait.rayon * zoom
    const graine = Math.round(trait.centre.x * 7 + trait.centre.y * 13) + 1000 * passage
    const n = nombreDePas(trait.etendue * rayon)
    for (let i = 0; i <= n; i++) {
      const angle = trait.debut + (trait.etendue * i) / n
      const r = rayon + tremblement((angle % (2 * Math.PI)) * rayon, graine)
      ajouter(trait.centre.x * zoom + r * Math.cos(angle), trait.centre.y * zoom + r * Math.sin(angle))
    }
  }
  return `M${points.join('L')}`
}

function nombreDePas(longueur: number): number {
  return Math.min(POINTS_MAX, Math.max(2, Math.ceil(longueur / PAS)))
}
