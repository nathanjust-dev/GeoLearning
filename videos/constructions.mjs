/**
 * Constructions propres aux vidéos, écrites avec les outils de l'application (même calcul, mêmes traits).
 * Chacune reçoit la classe Plan et les fonctions de géométrie de `src/`.
 */
const deg = (d) => (d * Math.PI) / 180

export const CONSTRUCTIONS = {
  /**
   * Ellipse par deux cercles, avec 24 points au lieu des 12 de l'application (décision D137).
   * Source : Encyclopædia Britannica, 1911, « Ellipse », construction 1 (b).
   */
  'ellipse-24'({ plan: p, pol, cercle, segment, courbe }) {
    const C = p.point('C', { x: 210, y: 148 })
    const [a, b] = [130, 70]
    p.donner(cercle(C, a))
    p.donner(cercle(C, b))
    const G = (t) => pol(C, a, t)
    const S = (t) => pol(C, b, t)
    const E = (t) => ({ x: G(t).x, y: S(t).y })
    const tours = Array.from({ length: 24 }, (_, i) => i * 15)
    const obliques = tours.filter((t) => t % 90 !== 0)

    p.etape('Partage', '', '', '')
    p.ligne(G(180), G(0))
    p.ligne(G(-90), G(90))
    // Le rayon se reporte six fois : les points à 30°, puis ceux à 15° à partir des diagonales.
    for (const t of [0, 90, 180, 270]) p.coup(G(t), a, [G(t + 60), G(t - 60)])
    const D = [45, 135].map((t) => {
      const [u, v] = [G(t - 45), G(t + 45)]
      const r = 0.8 * a
      const h = Math.hypot(u.x - v.x, u.y - v.y) / 2
      const q = pol(C, a * Math.SQRT1_2 - Math.sqrt(r * r - h * h), t)
      p.coup(u, r, [q], true)
      p.coup(v, r, [q], true)
      return t
    })
    for (const t of D) p.ligne(G(t), G(t + 180))
    for (const t of [45, 135, 225, 315]) p.coup(G(t), a, [G(t + 60), G(t - 60)])
    for (const t of tours.filter((t) => t < 180 && t % 45 !== 0)) p.ligne(G(t), G(t + 180))

    p.etape('Verticales', '', '', '')
    for (const t of obliques) p.ligne(G(t), E(t), 0, 5)
    p.etape('Horizontales', '', '', '')
    for (const t of obliques) p.ligne(S(t), E(t), 0, 5)
    p.construire(...tours.map(E))
    p.etape('Ellipse', '', '', '')
    p.tracer(courbe([...tours, 0].map(E)))
  },

  /**
   * Cylindre coupé en biais, développé par lignes parallèles.
   * Source : B. Coey, « Pipe on a Miter » (BCcampus) : vue de dessus partagée en 12, divisions rappelées sur la
   * coupe, développé partagé en 12, puis hauteurs reportées. La longueur vient du calcul π × D (décision D3).
   * Tôle sans épaisseur.
   */
  'cylindre-biais'({ plan: p, pol, cercle, segment, courbe }) {
    const R = 32
    const [cx, sol] = [72, 200]
    const O = { x: cx, y: 58 }
    /** Hauteur de la coupe à 45° : la plus courte en θ = 0, où se trouve le joint. */
    const hauteur = (theta) => 68 - R * Math.cos(theta)
    const L = 2 * Math.PI * R
    const x0 = 118
    const rangs = Array.from({ length: 13 }, (_, i) => i)
    const G = (i) => pol(O, R, 30 * i)
    const coupe = (i) => ({ x: G(i).x, y: sol - hauteur(deg(30 * i)) })
    const T = (i) => ({ x: x0 + (i * L) / 12, y: sol - hauteur(deg(30 * i)) })
    const pied = (i) => ({ x: x0 + (i * L) / 12, y: sol })
    const [bg, bd] = [{ x: cx - R, y: sol }, { x: cx + R, y: sol }]
    p.donner(cercle(O, R))
    for (const [u, v] of [[bg, bd], [bd, coupe(0)], [coupe(0), coupe(6)], [coupe(6), bg]]) p.donner(segment(u, v))
    p.roule = { R, L, hauteur, x0, sol }

    p.etape('Partage du cercle', '', '', '')
    p.ligne(G(6), G(0))
    p.ligne(G(9), G(3))
    for (const i of [0, 3, 6, 9]) p.coup(G(i), R, [G(i + 2), G(i - 2)])
    p.construire(...rangs.slice(0, 12).map(G))
    p.etape('Rappel sur la coupe', '', '', '')
    for (const i of [1, 2, 3, 4, 5]) p.ligne(G(i), { x: G(i).x, y: sol })
    p.construire(...rangs.slice(0, 7).map(coupe))
    p.etape('Développé', '', '', '')
    p.geste(segment(pied(0), pied(12)), [pied(0)], true)
    for (const i of rangs) p.geste(segment(pied(i), { x: pied(i).x, y: sol - 106 }), [pied(i)], true)
    p.etape('Report des hauteurs', '', '', '')
    for (const i of [6, 5, 4, 3, 2, 1, 0]) p.ligne(coupe(i), T(12 - i), 0, i === 0 ? 0 : 3)
    p.construire(...rangs.map(T))
    p.etape('Contour', '', '', '')
    p.tracer(segment(T(0), pied(0)), segment(pied(0), pied(12)), segment(pied(12), T(12)), courbe(rangs.map(T)))
  },
}

/** Tôle en cours d'enroulement : k = 0 à plat, k = 1 fermée. Les longueurs sont conservées. */
export function enrouler({ R, L }, s, h, k) {
  const u = s - L / 2
  if (k < 1e-6) return { x: u, y: h, z: 0 }
  const r = R / k
  return { x: r * Math.sin(u / r), y: h, z: r * (1 - Math.cos(u / r)) }
}
