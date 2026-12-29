/** Contrôles par le calcul, faits avant chaque rendu. Une figure inexacte arrête la production. */
const PRECISION = 1e-6

function exiger(nom, ecart, tolerance = PRECISION) {
  if (!(ecart <= tolerance)) throw new Error(`Contrôle échoué : ${nom}, écart ${ecart} mm`)
  return `${nom} : écart ${ecart.toExponential(1)} mm`
}

export const CONTROLES = {
  /** Chaque trait du résultat touche chaque cercle donné, exactement à l'un de ses bouts. */
  tangence(plan) {
    const cercles = plan.donnes.filter((t) => t.type === 'arc')
    return plan.resultat.flatMap(({ a, b }, i) =>
      cercles.flatMap(({ centre: c, rayon: r }, j) => {
        const l = Math.hypot(b.x - a.x, b.y - a.y)
        const d = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / l
        const contact = [a, b].find((p) => Math.abs(Math.hypot(p.x - c.x, p.y - c.y) - r) < 0.01)
        if (!contact) throw new Error('Contrôle échoué : aucun bout du trait n’est sur le cercle')
        // Angle droit au contact : produit scalaire du rayon et du trait, ramené à une longueur.
        const droit = Math.abs((contact.x - c.x) * (b.x - a.x) + (contact.y - c.y) * (b.y - a.y)) / l
        const nom = `trait ${i + 1}, cercle ${j + 1}`
        return [
          exiger(`${nom}, distance du centre au trait = rayon`, Math.abs(d - r)),
          exiger(`${nom}, bout sur le cercle`, Math.abs(Math.hypot(contact.x - c.x, contact.y - c.y) - r)),
          exiger(`${nom}, angle droit au contact`, droit),
        ]
      }),
    )
  },
}

/** Plus grand écart entre une courbe dessinée et une suite de points très serrés de la courbe exacte. */
const ecartMax = (dessinee, exacte) =>
  Math.max(...dessinee.map((q) => Math.min(...exacte.map((p) => Math.hypot(p.x - q.x, p.y - q.y)))))

/** Chaque point construit est sur l'ellipse, et la courbe dessinée ne s'en écarte pas visiblement. */
CONTROLES.ellipse = (plan, { suivreCourbe }) => {
  const c = plan.resultat.find((t) => t.type === 'courbe')
  const [xs, ys] = [c.points.map((p) => p.x), c.points.map((p) => p.y)]
  const [a, b] = [xs, ys].map((v) => (Math.max(...v) - Math.min(...v)) / 2)
  const o = { x: Math.min(...xs) + a, y: Math.min(...ys) + b }
  const points = Math.max(...c.points.map((p) => Math.abs(Math.hypot((p.x - o.x) / a, (p.y - o.y) / b) - 1))) * a
  const exacte = Array.from({ length: 20000 }, (_, i) => {
    const t = (i * Math.PI) / 10000
    return { x: o.x + a * Math.cos(t), y: o.y + b * Math.sin(t) }
  })
  const lignes = [
    exiger(`${c.points.length - 1} points sur l’ellipse de ${2 * a} × ${2 * b} mm`, points),
    exiger('courbe dessinée, au plus loin de l’ellipse exacte', ecartMax(suivreCourbe(c), exacte), 0.15),
  ]
  const cadre = plan.donnes.filter((t) => t.type === 'segment').flatMap((t) => [t.a, t.b])
  if (cadre.length) {
    const largeur = Math.max(...cadre.map((p) => p.x)) - Math.min(...cadre.map((p) => p.x))
    const hauteur = Math.max(...cadre.map((p) => p.y)) - Math.min(...cadre.map((p) => p.y))
    lignes.push(exiger('ellipse aux dimensions du rectangle', Math.abs(largeur - 2 * a) + Math.abs(hauteur - 2 * b)))
  }
  return lignes
}

/** Longueur du développé, hauteurs, forme de la courbe, puis coupe bien plane une fois la tôle enroulée. */
CONTROLES.cylindre = (plan, { suivreCourbe, enrouler }) => {
  const { R, L, hauteur, x0, sol } = plan.roule
  const c = plan.resultat.find((t) => t.type === 'courbe')
  const base = plan.resultat[1]
  const cercle = plan.donnes.find((t) => t.type === 'arc')
  const exacte = Array.from({ length: 8001 }, (_, i) => ({ x: x0 + (L * i) / 8000, y: sol - hauteur((2 * Math.PI * i) / 8000) }))
  // Coupe attendue : un plan à 45°, soit hauteur = 68 − distance à l'axe, comptée vers le joint.
  const enroulee = suivreCourbe(c).map((p) => enrouler(plan.roule, p.x - x0, sol - p.y, 1))
  const plan45 = Math.max(...enroulee.map((q) => Math.abs(q.y - (68 - (q.z - R))) / Math.SQRT2))
  const ferme = [0, L].map((s) => enrouler(plan.roule, s, 0, 1))
  return [
    exiger(`longueur du développé = périmètre du cercle = ${(2 * Math.PI * cercle.rayon).toFixed(2)} mm`,
      Math.abs(Math.hypot(base.b.x - base.a.x, base.b.y - base.a.y) - 2 * Math.PI * cercle.rayon)),
    exiger(`${c.points.length} hauteurs reportées`,
      Math.max(...c.points.map((p) => Math.abs(sol - p.y - hauteur((p.x - x0) / R))))),
    exiger('courbe dessinée, au plus loin de la courbe exacte', ecartMax(suivreCourbe(c), exacte), 0.2),
    exiger('tôle enroulée : les deux bords se rejoignent', Math.hypot(ferme[0].x - ferme[1].x, ferme[0].z - ferme[1].z)),
    exiger('tôle enroulée : écart de la coupe à un plan à 45°', plan45, 0.2),
  ]
}
