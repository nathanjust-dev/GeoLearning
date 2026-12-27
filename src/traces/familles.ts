import { ANGLES, QUADRILATERES, TRIANGLES } from './angles'
import { CERCLES_BASE, DIVISIONS } from './base'
import { CERCLES, RACCORDEMENTS } from './cercles'
import { ARCS_BRISES, COURBES, OVALES, PROPORTIONS } from './courbes'
import { POLYGONES } from './polygones'
import type { Famille } from './registre'

/** Constructions décrites geste par geste, rangées comme dans le menu (décision D114). */
export const FAMILLES_BASE = {
  divisions: { nom: 'Divisions', base: true, traces: DIVISIONS },
  cercles: { nom: 'Cercles et raccordements', base: true, traces: CERCLES_BASE },
} satisfies Record<string, Famille>

export const FAMILLES_COMPLEXES: Famille[] = [
  { nom: 'Angles remarquables', base: false, traces: ANGLES },
  { nom: 'Triangles', base: false, traces: TRIANGLES },
  { nom: 'Quadrilatères', base: false, traces: QUADRILATERES },
  { nom: 'Polygones réguliers', base: false, traces: POLYGONES },
  { nom: 'Cercles et tangentes', base: false, traces: CERCLES },
  { nom: 'Raccordements', base: false, traces: RACCORDEMENTS },
  { nom: 'Ovales et ellipses', base: false, traces: OVALES },
  { nom: 'Arcs d’architecture', base: false, traces: ARCS_BRISES },
  { nom: 'Courbes', base: false, traces: COURBES },
  { nom: 'Proportions', base: false, traces: PROPORTIONS },
]

export const FAMILLES: Famille[] = [...Object.values(FAMILLES_BASE), ...FAMILLES_COMPLEXES]
