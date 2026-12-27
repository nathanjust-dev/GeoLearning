/**
 * Virole droite. La tôle cintrée garde sa longueur sur la fibre neutre, prise au milieu
 * de l'épaisseur (décision D8). Le jeu de soudage est négligé (décision D31).
 */
export interface Virole {
  diametreExterieur: number
  epaisseur: number
  hauteur: number
}

export const diametreMoyen = (v: Virole) => v.diametreExterieur - v.epaisseur
export const longueurDeveloppee = (v: Virole) => Math.PI * diametreMoyen(v)

export function erreursDiametre(v: Virole) {
  return [
    {
      valeur: v.diametreExterieur - 2 * v.epaisseur,
      message:
        'C’est le diamètre intérieur : vous avez retiré deux épaisseurs. Où se trouve le milieu de la tôle ?',
    },
    {
      valeur: v.diametreExterieur + v.epaisseur,
      message: 'Vous avez ajouté l’épaisseur. Le milieu de la tôle est-il plus grand que l’extérieur ?',
    },
    { valeur: v.diametreExterieur, message: 'C’est le diamètre extérieur. Et l’épaisseur ?' },
  ]
}

export function erreursLongueur(v: Virole) {
  return [
    {
      valeur: Math.PI * v.diametreExterieur,
      message: 'Vous avez utilisé le diamètre extérieur. Quel diamètre garde sa longueur au cintrage ?',
    },
    {
      valeur: Math.PI * (v.diametreExterieur - 2 * v.epaisseur),
      message: 'Vous avez utilisé le diamètre intérieur. Quel diamètre garde sa longueur au cintrage ?',
    },
    {
      valeur: Math.PI * (v.diametreExterieur + v.epaisseur),
      message: 'Vous avez ajouté l’épaisseur au lieu de la retirer.',
    },
    {
      valeur: (Math.PI * diametreMoyen(v)) / 2,
      message: 'C’est la moitié de la longueur. Avez-vous utilisé le rayon à la place du diamètre ?',
    },
    { valeur: diametreMoyen(v), message: 'C’est le diamètre moyen. Il reste à le multiplier par π.' },
  ]
}
