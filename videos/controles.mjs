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
