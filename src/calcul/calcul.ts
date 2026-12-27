/** Lit un nombre écrit à la française ou non : « 628,3 », « 1 570.8 », « 200 mm ». */
export function lireNombre(texte: string): number | null {
  const net = texte.replace(/mm\s*$/i, '').replace(/[\s\u00a0\u202f]/g, '')
  return /^\d+([.,]\d+)?$/.test(net) ? Number(net.replace(',', '.')) : null
}

export function ecrireNombre(n: number, decimales: number): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: decimales, useGrouping: false })
}

/** Cotes utilisables dans un calcul, par leur nom : « RO », « AB », « R3 » (décision D125). */
export type Valeurs = Readonly<Record<string, number>>

/** Découpe l'expression en nombres, noms de cotes et signes. Les noms les plus longs passent d'abord. */
function decouper(expression: string, valeurs: Valeurs): (string | number)[] {
  const noms = Object.keys(valeurs).sort((a, b) => b.length - a.length)
  const jetons: (string | number)[] = []
  let nombreAvant = false
  let reste = expression.replace(/[\s\u00a0\u202f]/g, '')
  while (reste) {
    const nombre = /^\d+(?:[.,]\d+)?/.exec(reste)?.[0]
    const nom =
      noms.find((n) => reste.startsWith(n)) ?? noms.find((n) => reste.toLowerCase().startsWith(n.toLowerCase()))
    const pi = /^pi/i.test(reste)
    // « 2RO » vaut 2 × RO.
    if (nombreAvant && !nombre && nom) jetons.push('×')
    nombreAvant = !!nombre
    jetons.push(nombre ? Number(nombre.replace(',', '.')) : nom ? valeurs[nom]! : pi ? 'π' : reste[0]!)
    reste = reste.slice((nombre ?? nom ?? (pi ? 'pi' : '.')).length)
  }
  return jetons
}

/**
 * Calcule une expression : + − × ÷, parenthèses, π et noms de cotes. « 2π » vaut 2 × π.
 * Renvoie null si l'expression est incomplète ou impossible.
 */
export function calculer(expression: string, valeurs: Valeurs = {}): number | null {
  const jetons = decouper(expression, valeurs)
  if (jetons.length === 0) return null
  let i = 0

  const somme = (): number => {
    let total = produit()
    for (;;) {
      const signe = jetons[i]
      if (signe === '+') i++, (total += produit())
      else if (signe === '-' || signe === '−') i++, (total -= produit())
      else return total
    }
  }
  const produit = (): number => {
    let total = facteur()
    for (;;) {
      const signe = jetons[i]
      if (signe === '×' || signe === '*' || signe === 'x') i++, (total *= facteur())
      else if (signe === '÷' || signe === '/' || signe === ':') i++, (total /= facteur())
      else if (signe === 'π' || signe === '(') total *= facteur()
      else return total
    }
  }
  const facteur = (): number => {
    const jeton = jetons[i++]
    if (jeton === '-' || jeton === '−') return -facteur()
    if (jeton === 'π') return Math.PI
    if (jeton === '(') {
      const total = somme()
      return jetons[i++] === ')' ? total : NaN
    }
    return typeof jeton === 'number' ? jeton : NaN
  }

  const resultat = somme()
  return i === jetons.length && Number.isFinite(resultat) ? resultat : null
}

/** Longueur écrite dans une case ou pendant un tracé : un nombre, ou un calcul, avec ou sans « = » devant. */
export function lireCote(texte: string, valeurs: Valeurs = {}): number | null {
  const net = texte.trim().replace(/^=/, '').replace(/mm\s*$/i, '')
  const n = lireNombre(net) ?? calculer(net, valeurs)
  return n !== null && n > 1e-3 && n <= 5000 ? n : null
}

export type Controle = { juste: true } | { juste: false; message: string }

/**
 * Contrôle un résultat demandé au dixième de millimètre (décision D55). L'élève peut écrire le
 * nombre ou le calcul lui-même, par exemple « π × 200 » (décision D61). Les erreurs connues
 * sont expliquées ; sinon l'application dit qu'elle ne reconnaît pas la cause (décision D24).
 */
export function controler(
  saisie: string,
  attendu: number,
  erreurs: readonly { valeur: number; message: string }[] = [],
): Controle {
  const n = lireNombre(saisie) ?? calculer(saisie)
  if (n === null) {
    return { juste: false, message: 'Écrivez un nombre ou un calcul complet, par exemple 152,4 ou 3 × 50,8.' }
  }
  const ecart = Math.abs(n - attendu)
  if (ecart <= 0.05 + 1e-9) return { juste: true }
  if (ecart <= 1) {
    return {
      juste: false,
      message:
        'Vous êtes tout près, mais il faut le dixième de millimètre. Utilisez la touche π plutôt que 3,14, puis gardez un chiffre après la virgule.',
    }
  }
  const connue = erreurs.find((e) => Math.abs(n - e.valeur) <= Math.max(1, e.valeur * 0.001))
  return {
    juste: false,
    message:
      connue?.message ??
      'Ce résultat n’est pas le bon, et je ne reconnais pas la cause de l’erreur. Reprenez la formule terme par terme.',
  }
}
