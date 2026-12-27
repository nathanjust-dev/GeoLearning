import { describe, expect, test } from 'vitest'
import { resumer } from './Menu'
import {
  VIDE,
  ajouterApprentissage,
  ajouterExamen,
  blocOuvert,
  decoder,
  estReussi,
  examenOuvert,
  suiviDe,
  type Progression,
} from './progression'

const examens = (...justes: number[]) =>
  justes.reduce<Progression>((p, j) => ajouterExamen(p, 'n', { justes: j, total: 4 }), {})

describe('progression', () => {
  test('seul un examen entièrement juste réussit le niveau', () => {
    expect(estReussi(suiviDe(ajouterApprentissage({}, 'n'), 'n'))).toBe(false)
    expect(estReussi(suiviDe(examens(3), 'n'))).toBe(false)
    expect(estReussi(suiviDe(examens(3, 4), 'n'))).toBe(true)
  })
  test('l’examen attend un apprentissage terminé', () => {
    expect(examenOuvert(VIDE)).toBe(false)
    expect(examenOuvert(suiviDe(ajouterApprentissage({}, 'n'), 'n'))).toBe(true)
  })
  test('le meilleur bilan est gardé, un niveau réussi le reste', () => {
    expect(suiviDe(examens(2, 4, 1), 'n')).toEqual({ apprentissages: 0, examens: 3, meilleur: { justes: 4, total: 4 } })
  })
  test('enregistrer puis relire', () => {
    const p = ajouterApprentissage(examens(3), 'autre')
    expect(decoder(JSON.stringify(p))).toEqual(p)
  })
  test('données absentes ou abîmées : ignorées sans planter', () => {
    for (const t of [null, '', 'xx', '[]', 'null', '3', '{"n":4}', '{"n":{"apprentissages":-1,"examens":0}}']) {
      expect(decoder(t)).toEqual({})
    }
    const p = decoder('{"n":{"apprentissages":2,"examens":1,"meilleur":{"justes":9,"total":4}},"m":null}')
    expect(p).toEqual({ n: { apprentissages: 2, examens: 1, meilleur: null } })
  })
  test('résumé', () => {
    expect(resumer(VIDE)).toBe('Pas encore essayé.')
    expect(resumer({ apprentissages: 2, examens: 1, meilleur: { justes: 3, total: 4 } })).toBe(
      '2 apprentissages terminés, 1 examen rendu. Meilleur bilan : 3 sur 4.',
    )
  })
})

describe('déblocage', () => {
  const blocs = [
    { niveaux: [{ id: 'a', indispensable: true }, { id: 'b', indispensable: false }] },
    { niveaux: [{ id: 'c', indispensable: true }] },
    { niveaux: [{ id: 'd', indispensable: true }] },
  ]
  const juste = { justes: 3, total: 3 }
  const ouverts = (p: Progression, actif = true) => blocs.map((_, i) => blocOuvert(blocs, i, p, actif))
  test('inactif : tout est ouvert', () => expect(ouverts({}, false)).toEqual([true, true, true]))
  test('actif : les niveaux indispensables suffisent', () => {
    expect(ouverts({})).toEqual([true, false, false])
    expect(ouverts(ajouterExamen({}, 'b', juste))).toEqual([true, false, false])
    const p = ajouterExamen({}, 'a', juste)
    expect(ouverts(p)).toEqual([true, true, false])
    expect(ouverts(ajouterExamen(p, 'c', juste))).toEqual([true, true, true])
  })
})
