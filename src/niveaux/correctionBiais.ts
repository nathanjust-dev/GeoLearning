import { calculer, ecrireNombre, lireNombre } from '../calcul/calcul'
import { diametreMoyen, erreursLongueur, longueurDeveloppee } from '../calcul/virole'
import type { Point, Trait } from '../geometrie/traits'
import { aRevoir, corrigerCalcul, juste, nonEvalue, type Critere } from './correction'
import {
  colonnesDe,
  commenceParLaPlusLongue,
  enOrdre,
  hauteursBiais,
  passages,
  viroleDe,
  type Biais,
  type Colonne,
} from './developpeBiais'
import { TOLERANCE, pointsSurLigne, type Depart } from './developpeVirole'

/** Développé reconnu dans le dessin, quelle que soit la longueur reportée. */
interface Figure {
  longueur: number
  colonnes: Colonne[]
  /** Hauteur retenue sur chaque perpendiculaire : celle de la courbe, sinon la plus proche de l'attendue. */
  points: (Point | null)[]
  courbe: 'juste' | 'absente' | 'fausse'
}

const mm = (n: number) => `${ecrireNombre(n, 1)}\u00a0mm`

/**
 * Bilan de la virole coupée en biais (décision D26). La construction est jugée sur la longueur que l'élève
 * a reportée : une erreur de calcul ne la rend pas fausse.
 */
export function corrigerBiais(traits: readonly Trait[], b: Biais, depart: Depart, calcul: string): Critere[] {
  const f = figureRetenue(traits, b, depart)
  const levees = f?.colonnes.filter((c) => c.montants.length > 0).length ?? 0
  const marquees = f?.colonnes.filter((c) => c.marques.length > 0).length ?? 0
  const reponse = corrigerCalcul(calcul, viroleDe(b))
  if (!f || marquees < f.colonnes.length) {
    const message = !f
      ? 'Aucune division n’est marquée sur la ligne de départ.'
      : levees < f.colonnes.length
        ? `${levees} perpendiculaire${levees > 1 ? 's' : ''} sur 13 ${levees > 1 ? 'partent' : 'part'} d’une division régulière de la longueur reportée.`
        : `Une hauteur est marquée sur ${marquees} perpendiculaire${marquees > 1 ? 's' : ''} sur 13.`
    const manques = f?.colonnes.filter((c) => c.pieds.length > 0 && c.marques.length === 0) ?? []
    return [
      reponse,
      aRevoir(
        'Construction',
        message,
        manques.map((c) => ({ type: 'point', point: c.pieds[0]! })),
      ),
      nonEvalue('Cotes', 'Le développé est incomplet : ses cotes ne peuvent pas être jugées.'),
      nonEvalue('Courbe', 'Elle ne peut pas être jugée tant qu’il manque des hauteurs.'),
    ]
  }
  return [
    reponse,
    juste(
      'Construction',
      'Treize perpendiculaires partent de divisions égales, et chacune porte une hauteur construite.',
    ),
    corrigerCotes(f, b, depart, calcul),
    f.courbe === 'juste'
      ? juste('Courbe', 'Elle passe exactement par un point construit sur chaque perpendiculaire, d’un bord à l’autre.')
      : aRevoir(
          'Courbe',
          f.courbe === 'absente'
            ? 'Les points ne sont pas reliés par une courbe.'
            : 'Elle doit passer exactement par un point construit sur chacune des treize perpendiculaires, dans l’ordre et en une seule fois.',
          traits.filter((t) => t.type === 'courbe').map((trait) => ({ type: 'trait', trait })),
        ),
  ]
}

function corrigerCotes(f: Figure, b: Biais, depart: Depart, calcul: string): Critere {
  const virole = viroleDe(b)
  const attendue = longueurDeveloppee(virole)
  const attendues = hauteursBiais(b)
  const points = f.points as Point[]
  const fausses = points.filter((p, k) => Math.abs(depart.a.y - p.y - attendues[k]!) > TOLERANCE)
  const longueurJuste = Math.abs(f.longueur - attendue) <= TOLERANCE
  const calculee = lireNombre(calcul) ?? calculer(calcul)
  const n = points.length - fausses.length
  const phrases = [
    `Longueur ${mm(f.longueur)} pour ${mm(attendue)} attendus. ${n} hauteur${n > 1 ? 's' : ''} juste${n > 1 ? 's' : ''} sur 13.`,
  ]
  if (!longueurJuste) {
    const connue = erreursLongueur(virole).find((e) => Math.abs(e.valeur - f.longueur) <= TOLERANCE)
    if (calculee !== null && Math.abs(calculee - f.longueur) <= TOLERANCE) {
      phrases.push('Votre report est fidèle à votre calcul : c’est le calcul qu’il faut revoir.')
    } else if (connue) phrases.push(connue.message)
  }
  if (
    fausses.length > 0 &&
    commenceParLaPlusLongue(
      points.map((p) => [p]),
      b,
      depart,
    )
  ) {
    phrases.push('Le développé commence par la génératrice la plus longue : le joint demandé est sur la plus courte.')
  }
  const message = phrases.join(' ')
  return longueurJuste && fausses.length === 0
    ? juste('Cotes', message)
    : aRevoir(
        'Cotes',
        message,
        [...(longueurJuste ? [] : [f.colonnes.at(-1)!.pieds[0]!]), ...fausses].map((point) => ({
          type: 'point',
          point,
        })),
      )
}

/** Longueur dont les douzièmes portent le plus de perpendiculaires, puis la plus proche de l'attendue. */
function figureRetenue(traits: readonly Trait[], b: Biais, depart: Depart): Figure | null {
  const attendue = longueurDeveloppee(viroleDe(b))
  const essais = pointsSurLigne(traits, depart)
    .map((p) => p.x - depart.a.x)
    .filter((l) => l > 12 * TOLERANCE)
    .map((longueur) => ({ longueur, colonnes: colonnesDe(traits, b, depart, longueur) }))
    .map((f) => ({ ...f, note: f.colonnes.filter((c) => c.montants.length > 0).length }))
    .sort((f, g) => g.note - f.note || Math.abs(f.longueur - attendue) - Math.abs(g.longueur - attendue))
  const retenue = essais[0]
  if (!retenue) return null
  const { longueur, colonnes } = retenue
  const courbes = traits
    .filter((t) => t.type === 'courbe')
    .map((c) => ({ c, points: passages(c, colonnes) }))
    .sort((x, y) => y.points.filter(Boolean).length - x.points.filter(Boolean).length)
  const attendues = hauteursBiais(b)
  const ecart = (p: Point, k: number) => Math.abs(depart.a.y - p.y - attendues[k]!)
  const meilleure = courbes[0]
  return {
    longueur,
    colonnes,
    points: colonnes.map(
      ({ marques }, k) => meilleure?.points[k] ?? [...marques].sort((p, q) => ecart(p, k) - ecart(q, k))[0] ?? null,
    ),
    courbe: !meilleure ? 'absente' : meilleure.points.every(Boolean) && enOrdre(meilleure.c) ? 'juste' : 'fausse',
  }
}

export function calculBiais(b: Biais): string[] {
  const virole = viroleDe(b)
  const [longueur, h] = [longueurDeveloppee(virole), hauteursBiais(b)]
  return [
    `Ø moyen = ${b.diametreExterieur} − ${b.epaisseur} = ${diametreMoyen(virole)} mm`,
    `Longueur développée = π × ${diametreMoyen(virole)} = ${ecrireNombre(longueur, 1)} mm, soit douze parties de ${ecrireNombre(longueur / 12, 2)} mm`,
    `Hauteurs sur la fibre neutre, de la génératrice 1 à la 7 : ${h
      .slice(0, 7)
      .map((x) => ecrireNombre(x, 1))
      .join(' ; ')} mm`,
  ]
}
