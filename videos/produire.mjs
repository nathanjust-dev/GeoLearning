/**
 * Fabrique une vidéo verticale à partir d'un tracé de l'application.
 *   node videos/produire.mjs tangentes-point [--voix am_michael] [--images 1,5.5]
 * `--images` : seulement des images fixes aux instants donnés, pour contrôler sans tout calculer.
 * Le script lit les modules de src/ sans les modifier.
 */
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { CONSTRUCTIONS, enrouler } from './constructions.mjs'
import { CONTROLES } from './controles.mjs'

const ICI = path.dirname(fileURLToPath(import.meta.url))
const RACINE = path.dirname(ICI)
const [id, ...options] = process.argv.slice(2)
const option = (nom, defaut) => (options.includes(nom) ? options[options.indexOf(nom) + 1] : defaut)
if (!id) throw new Error('Indiquer une scène, par exemple : node videos/produire.mjs tangentes-point')

const IPS = 30
const [LARGEUR, HAUTEUR] = [1080, 1920]
/** Zone du dessin (px) : loin des bords, des boutons de droite et du texte du bas des deux plateformes. */
const ZONE = { x1: 130, x2: 950, y1: 490, y2: 1470 }
/** Vitesse du crayon (px/s) : le résultat se trace plus lentement que la construction. */
const VITESSE = { fin: 900, fort: 560 }

const scene = JSON.parse(fs.readFileSync(path.join(ICI, 'scenes', `${id}.json`), 'utf8'))
const cache = path.join(ICI, '.cache', id)
const sortie = path.join(ICI, 'sorties', id)
for (const d of [cache, sortie]) fs.mkdirSync(d, { recursive: true })
const python = (...args) =>
  execFileSync(path.join(ICI, '.cache/venv/bin/python'), [path.join(ICI, 'son.py'), ...args], { stdio: 'inherit' })
const nu = (texte) => texte.replaceAll('*', '').replace(/\s*\|\s*/g, ' ')
/** Groupes de mots, affichés l'un après l'autre sur une seule ligne. */
const groupesDe = (texte) => texte.split('|').map((g) => g.trim())

// --- Tracé de l'application ----------------------------------------------------------------

const serveur = await createServer({
  root: RACINE,
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
  cacheDir: path.join(ICI, '.cache/vite'),
})
const { FAMILLES } = await serveur.ssrLoadModule('/src/traces/familles.ts')
const { creerPlan } = await serveur.ssrLoadModule('/src/traces/registre.ts')
const geometrie = await serveur.ssrLoadModule('/src/geometrie/traits.ts')
const outils = await serveur.ssrLoadModule('/src/traces/plan.ts')
const { suivreCourbe } = geometrie
const { chemin } = await serveur.ssrLoadModule('/src/dessin/TraitCrayon.tsx')
await serveur.close()

/** Tracé de l'application, ou construction propre aux vidéos si la scène en nomme une. */
function lirePlan() {
  if (scene.construction) {
    const plan = new outils.Plan(true)
    CONSTRUCTIONS[scene.construction]({ plan, ...outils, ...geometrie })
    return plan
  }
  const famille = FAMILLES.find((f) => f.traces.some((t) => t.id === scene.trace))
  if (!famille) throw new Error(`Tracé absent de l'application : ${scene.trace}`)
  return creerPlan(famille.traces.find((t) => t.id === scene.trace), famille.base, 0)
}
const plan = lirePlan()
const gestes = plan.etapes.flatMap((e) => e.gestes)
const pointsEtape = (i) => [i].flat().flatMap((e) => plan.etapes[e].exigences).filter((e) => e.type === 'point').map((e) => e.point)

for (const ligne of CONTROLES[scene.controle](plan, { suivreCourbe, enrouler })) console.log('✓', ligne)
const montres = scene.phrases.flatMap((p) => p.gestes ?? [])
if (montres.length !== gestes.length || montres.some((g, i) => g !== i))
  throw new Error(`La scène doit montrer les ${gestes.length} gestes du tracé, dans l'ordre`)
for (const p of scene.phrases)
  for (const phrase of nu(p.en).split(/(?<=[.?!])\s/))
    if (phrase.split(/\s+/).length > 8) throw new Error(`Phrase de plus de 8 mots : ${phrase}`)

// --- Mise en page --------------------------------------------------------------------------

const lineaire = (a, b, k) => ({ x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) })
const surArc = (t, k) => ({
  x: t.centre.x + t.rayon * Math.cos(t.debut + k * t.etendue),
  y: t.centre.y + t.rayon * Math.sin(t.debut + k * t.etendue),
})
/** Position de la mine après une part k du trait. */
const suites = new Map()
const suite = (t) => suites.get(t) ?? suites.set(t, suivreCourbe(t)).get(t)
const mine = (t, k) => {
  if (t.type === 'segment') return lineaire(t.a, t.b, k)
  if (t.type === 'arc') return surArc(t, k)
  const [s, i] = [suite(t), k * (suite(t).length - 1)]
  return lineaire(s[Math.floor(i)], s[Math.ceil(i)], i % 1)
}
const echantillon = (t) => Array.from({ length: 121 }, (_, i) => mine(t, i / 120))
const angle = (scene.rotation * Math.PI) / 180
const tourner = (p) => ({
  x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
  y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
})
const tous = [...plan.donnes, ...gestes.map((g) => g.trait)].flatMap(echantillon).map(tourner)
const [xs, ys] = [tous.map((p) => p.x), tous.map((p) => p.y)]
const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
const zoom = Math.min((ZONE.x2 - ZONE.x1) / (x2 - x1), (ZONE.y2 - ZONE.y1) / (y2 - y1))
/** Feuille (mm) vers écran (px). */
const ecran = (p) => {
  const q = tourner(p)
  return {
    x: (ZONE.x1 + ZONE.x2) / 2 + (q.x - (x1 + x2) / 2) * zoom,
    y: (ZONE.y1 + ZONE.y2) / 2 + (q.y - (y1 + y2) / 2) * zoom,
  }
}
const origine = ecran({ x: 0, y: 0 })
const repere = `translate(${origine.x} ${origine.y}) rotate(${scene.rotation}) scale(${zoom})`
const longueur = (t) => {
  const e = echantillon(t)
  return zoom * e.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - e[i].x, p.y - e[i].y), 0)
}

// --- Montage : la voix fixe la durée minimale de chaque étape --------------------------------

fs.writeFileSync(
  path.join(cache, 'textes.json'),
  JSON.stringify({ voix: option('--voix', 'am_michael+am_fenrir'), textes: scene.phrases.map((p) => groupesDe(p.en).map(nu)) }),
)
python('voix', path.join(cache, 'textes.json'), cache)
const { durees, departs } = JSON.parse(fs.readFileSync(path.join(cache, 'durees.json'), 'utf8'))

/** Un mot affiché juste avant d'être dit paraît synchronisé ; affiché après, il paraît en retard (s). */
const AVANCE = 0.05
const montage = { voix: [], gestes: [], points: [] }
const reperes = []
const groupes = []
const roulages = []
let t0 = 0
const etapes = scene.phrases.map((p, i) => {
  const debut = t0
  const depart = debut + (i === 0 ? 0.1 : 0.2)
  montage.voix.push(depart)
  groupesDe(p.en).forEach((en, n) => groupes.push({ en, debut: Math.max(0, depart + departs[i][n] - AVANCE) }))
  const naturels = (p.gestes ?? []).map((g) => {
    const t = gestes[g].trait
    return Math.max(0.42, longueur(t) / (t.crayon === 'fort' ? VITESSE.fort : VITESSE.fin))
  })
  const trace = naturels.reduce((s, d) => s + d, 0)
  // Phrase plus longue que le tracé : on ralentit le crayon, jamais la voix.
  const etire = trace > 0 ? Math.max(1, (durees[i] - 0.1) / trace) : 1
  let t = depart
  if (p.cascade) {
    // Beaucoup de petits traits : ils partent l'un après l'autre sans attendre la fin du précédent.
    const n = p.gestes.length
    const temps = Math.max(p.cascade, durees[i])
    const dernier = naturels.at(-1)
    p.gestes.forEach((g, j) => {
      const d = depart + (j / Math.max(1, n - 1)) * (temps - dernier)
      montage.gestes.push({ geste: g, debut: d, fin: d + naturels[j] })
      t = Math.max(t, d + naturels[j])
    })
  } else for (const [n, g] of (p.gestes ?? []).entries()) {
    const d = naturels[n] * etire
    montage.gestes.push({ geste: g, debut: t, fin: t + d * 0.94 })
    t += d
  }
  if (p.points !== undefined) {
    // Sans tracé dans l'étape, les points tombent pendant la phrase.
    const premier = p.gestes ? t : depart + durees[i] * 0.55
    const poses = pointsEtape(p.points)
    const ecart = Math.min(0.4, (p.pose ?? 1) / poses.length)
    poses.forEach((point, n) => {
      const instant = premier + n * ecart
      reperes.push({ point, debut: instant, petit: poses.length > 4 })
      montage.points.push(instant)
      t = Math.max(t, instant + 0.5)
    })
  }
  if (p.roule) {
    // Pendant l'accroche, la forme plate reste visible une seconde avant de s'enrouler.
    const d = i === 0 ? 1 : debut + 1
    roulages.push({ apparait: i === 0 ? -1 : debut, debut: d, fin: d + 1.7 })
    t = d + 1.7
  }
  t0 = Math.max(depart + durees[i] + 0.25, t + 0.15) + (p.silence ?? 0)
  return { ...p, debut, fin: t0 }
})
montage.duree = Math.ceil((t0 + 0.35) * IPS) / IPS
etapes.at(-1).fin = montage.duree
// Le premier groupe revient juste avant la fin, pour que la dernière image rejoigne la première.
groupes[0].debut = -1
groupes.push({ ...groupes[0], debut: montage.duree - 0.23 })
if (montage.duree < 15 || montage.duree > 30) throw new Error(`Durée hors des 15 à 30 s : ${montage.duree.toFixed(1)} s`)
console.log(`Durée : ${montage.duree.toFixed(2)} s`)

// --- Image à l'instant t ---------------------------------------------------------------------

const deg = (d) => (d * Math.PI) / 180
const borner = (k) => Math.min(1, Math.max(0, k))
const doux = (k) => k * k * (3 - 2 * k)
const fondu = (t, debut, duree) => doux(borner((t - debut) / duree))
const trace = (t, classe = '') => `<path class="trait trait-${t.crayon} ${classe}" d="${chemin(t, 1)}"/>`
const partiel = (t, k) => {
  if (k >= 1) return trace(t)
  if (t.type === 'segment') return trace({ ...t, b: mine(t, k) })
  if (t.type === 'arc') return trace({ ...t, etendue: t.etendue * k })
  const s = suite(t)
  const points = [...s.slice(0, Math.floor(k * (s.length - 1)) + 1), mine(t, k)]
  return `<path class="trait trait-${t.crayon}" d="M${points.map((p) => `${p.x} ${p.y}`).join('L')}"/>`
}
const rond = (p, r, attributs) => {
  const e = ecran(p)
  return `<circle cx="${e.x}" cy="${e.y}" r="${r}" ${attributs}/>`
}
/** Le groupe surgit en grossissant un peu au-delà de sa taille, puis se cale. */
const sousTitre = (t) => {
  const { en, debut } = groupes.findLast((g) => t >= g.debut)
  const k = borner((t - debut) / 0.17)
  const taille = 1 + 0.44 * (k - 1) ** 3 + 0.24 * (k - 1) ** 2
  return `<p style="font-size:${tailles.get(en)}px;opacity:${borner(0.4 + k * 2)};transform:scale(${taille})">${en.replace(/\*(.+?)\*/g, '<em>$1</em>')}</p>`
}

const accroche = etapes[0]
const final = etapes.at(-1)

/**
 * Tôle du développé, à plat, enroulée ou entre les deux. `r` : enroulement de 0 à 1 ; `m` : passage de la
 * place qu'elle a sur la construction (0) au centre de l'écran (1). Chaque bande est placée par le calcul.
 */
const BANDES = 96
function tole(r, m) {
  const { L, R, hauteur } = plan.roule
  const k = doux(borner(r / 0.68))
  const lacet = deg(125) * doux(borner((r - 0.5) / 0.5))
  const penche = deg(24) * k
  const [de, vers] = [ecran({ x: plan.roule.x0 + L / 2, y: plan.roule.sol - 50 }), { x: 540, y: (ZONE.y1 + ZONE.y2) / 2 }]
  const centre = lineaire(de, vers, m)
  const echelle = zoom + ((LARGEUR - 260) / L - zoom) * m + 2.9 * k
  const tourne = deg(scene.rotation) * (1 - m)
  const place = (s, h) => {
    const q = enrouler(plan.roule, s, h, k)
    const z0 = q.z - k * R
    const x = q.x * Math.cos(lacet) + z0 * Math.sin(lacet)
    const z = z0 * Math.cos(lacet) - q.x * Math.sin(lacet)
    const y = -(h - 50) * Math.cos(penche) - z * Math.sin(penche)
    return {
      x: centre.x + echelle * (x * Math.cos(tourne) - y * Math.sin(tourne)),
      y: centre.y + echelle * (x * Math.sin(tourne) + y * Math.cos(tourne)),
      z,
      face: x,
    }
  }
  const trait = (a, b, classe) => `<line class="${classe}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`
  const bords = Array.from({ length: BANDES + 1 }, (_, i) => {
    const s = (i * L) / BANDES
    return { bas: place(s, 0), haut: place(s, hauteur(s / R)) }
  })
  return bords
    .slice(1)
    .map((d, i) => {
      const g = bords[i]
      // Largeur vue de face, de −1 (intérieur) à 1 (extérieur) : elle donne aussi l'ombrage.
      const vue = (d.bas.face - g.bas.face) / (L / BANDES)
      const clair = vue > 0 ? 24 + 13 * vue : 15 - 4 * vue
      const quad = [g.bas, d.bas, d.haut, g.haut].map((p) => `${p.x},${p.y}`).join(' ')
      return {
        z: (g.bas.z + d.bas.z) / 2,
        svg:
          `<polygon points="${quad}" style="fill:hsl(204 48% ${clair}%);stroke:hsl(204 48% ${clair}%);stroke-width:1.5"/>` +
          (i % 8 === 0 && i > 0 ? trait(g.bas, g.haut, 'generatrice') : '') +
          // Au dos du tube, le bas est caché par l'avant.
          (vue > 0 ? trait(g.bas, d.bas, 'bord') : '') +
          trait(g.haut, d.haut, 'bord') +
          (i === 0 ? trait(g.bas, g.haut, 'joint') : '') +
          (i === BANDES - 1 ? trait(d.bas, d.haut, 'joint') : ''),
      }
    })
    .sort((a, b) => b.z - a.z)
    .map((b) => b.svg)
    .join('')
}

/** Part visible de la tôle et de la construction, et état de l'enroulement. */
function roulage(t) {
  if (!plan.roule) return { tole: '', reste: 1 }
  const [premier, second] = roulages
  if (t < accroche.fin + 0.4) {
    const visible = 1 - fondu(t, accroche.fin, 0.4)
    return { tole: `<g opacity="${visible}">${tole(borner((t - premier.debut) / (premier.fin - premier.debut)), 1)}</g>`, reste: 1 - visible }
  }
  if (t < second.apparait) return { tole: '', reste: 1 }
  // À la fin, la tôle se remet à plat : la dernière image rejoint la première.
  const retour = borner((t - (montage.duree - 1.75)) / 1.6)
  const r = borner((t - second.debut) / (second.fin - second.debut)) - retour
  return { tole: tole(r, fondu(t, second.apparait + 0.1, 0.8)), reste: 1 - fondu(t, second.apparait, 0.35) }
}

function image(t) {
  const debutTrace = accroche.fin
  // La vidéo s'ouvre et se ferme sur le résultat seul : la dernière image rejoint la première.
  const visionneFinale = plan.roule ? 0 : 1 - fondu(t, debutTrace, 0.45)
  const rouleau = roulage(t)
  const construction = plan.roule ? rouleau.reste : 1 - fondu(t, final.debut, 0.9)
  const [fins, forts] = [[], []]
  let guide = ''
  for (const g of montage.gestes) {
    if (t <= g.debut) continue
    const trait = gestes[g.geste].trait
    const k = doux(borner((t - g.debut) / (g.fin - g.debut)))
    if (k > 0) (trait.crayon === 'fort' ? forts : fins).push(partiel(trait, k))
    if (k < 1) {
      const p = mine(trait, k)
      if (trait.type === 'arc') {
        const [c, m] = [ecran(trait.centre), ecran(p)]
        guide += `<line class="rayon" x1="${c.x}" y1="${c.y}" x2="${m.x}" y2="${m.y}"/>${rond(trait.centre, 8, 'class="pointe"')}`
      }
      guide += rond(p, 11, 'class="mine"')
    }
  }
  const poses = reperes
    .filter((r) => t >= r.debut)
    .map(({ point, debut, petit }) => {
      const r = petit ? 10 : 14
      const k = borner((t - debut) / 0.7)
      return (
        rond(point, r * Math.min(1, (t - debut) / 0.12), 'class="contact"') +
        (k < 1 ? rond(point, r + (petit ? 28 : 60) * doux(k), `class="onde" opacity="${1 - k}"`) : '')
      )
    })
    .join('')
  // Données de l'exercice : une onde les présente juste après l'accroche.
  const present = borner((t - debutTrace - 0.5) / 0.8)
  const donnes = plan.points
    .map(({ position }) => rond(position, 11, 'class="donne"') +
      (present > 0 && present < 1 ? rond(position, 11 + 50 * present, `class="onde" opacity="${1 - present}"`) : ''))
    .join('')
  return `<svg width="${LARGEUR}" height="${HAUTEUR}">
    <g transform="${repere}">
      <g class="construction" opacity="${construction}">${fins.join('')}</g>
      <g class="donnees" opacity="${rouleau.reste}">${plan.donnes.map((d) => trace(d)).join('')}</g>
      <g class="resultat-video" opacity="${visionneFinale}">${visionneFinale > 0 ? plan.resultat.map((r) => trace(r)).join('') : ''}</g>
      <g class="resultat-video" opacity="${rouleau.reste}">${forts.join('')}</g>
    </g>
    ${donnes}<g opacity="${construction}">${poses}</g>${guide}${rouleau.tole}
  </svg>
  <div class="sous-titre">${sousTitre(t)}</div>`
}

// --- Rendu -------------------------------------------------------------------------------------

const style = `${fs.readFileSync(path.join(RACINE, 'src/style.css'), 'utf8')}
  body { width: ${LARGEUR}px; height: ${HAUTEUR}px; overflow: hidden; background: var(--fond); }
  svg { position: absolute; inset: 0; }
  .trait { vector-effect: non-scaling-stroke; }
  .construction .trait { stroke-width: 3; stroke-opacity: 0.55; }
  .donnees .trait { stroke-width: 7; }
  .resultat-video .trait { stroke-width: 13; }
  .bord { stroke: var(--vif); stroke-width: 12; stroke-linecap: round; }
  .joint { stroke: var(--vif); stroke-width: 9; stroke-linecap: round; }
  .generatrice { stroke: #a9c8db; stroke-width: 2; opacity: 0.35; }
  .donne { fill: var(--texte); }
  .contact { fill: var(--accroche); }
  .onde { fill: none; stroke: var(--accroche); stroke-width: 5; }
  .mine { fill: #fff; }
  .pointe { fill: var(--guide); }
  .rayon { stroke: var(--guide); stroke-width: 3; stroke-dasharray: 10 10; opacity: 0.7; }
  .sous-titre { position: absolute; left: 0; width: 100%; top: 250px; height: 170px; }
  .sous-titre { display: flex; align-items: center; justify-content: center; }
  .sous-titre p { margin: 0; white-space: nowrap; font: 800 124px/1 Inter, 'DejaVu Sans', sans-serif; color: #fff; }
  .sous-titre em { font-style: normal; color: var(--vif); }`

let playwright
try {
  playwright = createRequire(import.meta.url)('playwright')
} catch {
  playwright = createRequire('/')('playwright')
}
const navigateur = await playwright.chromium.launch()
const page = await navigateur.newPage({ viewport: { width: LARGEUR, height: HAUTEUR } })
await page.setContent(`<!doctype html><style>${style}</style><body></body>`)
// Même grande taille partout, réduite seulement si le groupe déborde de la ligne.
const tailles = new Map(
  await page.evaluate(
    ({ textes, largeur, max }) => {
      const c = document.createElement('canvas').getContext('2d')
      c.font = '800 100px Inter, "DejaVu Sans", sans-serif'
      return textes.map(([en, nu]) => [en, Math.min(max, Math.floor((largeur / c.measureText(nu).width) * 100))])
    },
    { textes: groupes.map((g) => [g.en, nu(g.en)]), largeur: 880, max: 124 },
  ),
)
for (const [en, taille] of tailles) if (taille < 92) throw new Error(`Groupe trop long pour une ligne : ${en}`)
const photo = async (t) => {
  await page.evaluate((html) => {
    document.body.innerHTML = html
  }, image(t))
  return page.screenshot({ type: 'png' })
}

const instants = option('--images', '')
if (instants) {
  for (const t of instants.split(',').map(Number)) fs.writeFileSync(path.join(cache, `image-${t}.png`), await photo(t))
  await navigateur.close()
  process.exit(0)
}

const total = Math.round(montage.duree * IPS)
const muette = path.join(cache, 'muette.mp4')
const encodeur = spawn(
  'ffmpeg',
  ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', `${IPS}`, '-i', '-', '-vf',
    'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', muette],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
for (let i = 0; i < total; i++) {
  if (!encodeur.stdin.write(await photo(i / IPS))) await once(encodeur.stdin, 'drain')
  if (i % 150 === 0) console.log(`Image ${i} / ${total}`)
}
encodeur.stdin.end()
const [code] = await once(encodeur, 'close')
if (code !== 0) throw new Error('Échec de l’encodage')
await navigateur.close()

// --- Son -----------------------------------------------------------------------------------------

fs.writeFileSync(path.join(cache, 'montage.json'), JSON.stringify(montage))
python('mixage', path.join(cache, 'montage.json'), cache)
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
const son = ['-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k']
const fichier = (suffixe) => path.join(sortie, `${id}${suffixe}`)
// Gain fixe sur la voix : un réglage automatique remonterait le crayon pendant les silences.
const { stderr } = await new Promise((fini) => {
  const p = spawn('ffmpeg', ['-hide_banner', '-i', path.join(cache, 'voix.wav'), '-af', 'ebur128', '-f', 'null', '-'])
  let stderr = ''
  p.stderr.on('data', (d) => (stderr += d))
  p.on('close', () => fini({ stderr }))
})
const niveau = Number(stderr.match(/Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/)[1])
ffmpeg('-i', muette, '-i', path.join(cache, 'voix.wav'), '-i', path.join(cache, 'sans-voix.wav'), '-filter_complex',
  `[1]volume=${-15 - niveau}dB,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2.35[v];[v][2]amix=inputs=2:normalize=0,aresample=48000,alimiter=limit=0.84:level=0[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', ...son, '-movflags', '+faststart', fichier('.mp4'))
ffmpeg('-i', muette, '-i', path.join(cache, 'sans-voix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...son,
  '-movflags', '+faststart', fichier('-sans-voix.mp4'))

// --- Textes ----------------------------------------------------------------------------------------

const heure = (s) => new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',')
const srt = (langue) =>
  etapes.map((e, i) => `${i + 1}\n${heure(e.debut)} --> ${heure(e.fin)}\n${nu(e[langue])}\n`).join('\n')
fs.writeFileSync(fichier('-sous-titres-en.srt'), srt('en'))
fs.writeFileSync(fichier('-sous-titres-fr.srt'), srt('fr'))
const { youtube, tiktok } = scene.publication
const bloc = (nom, p) => `=== ${nom} ===\n\nTITLE\n${p.titre}\n\nDESCRIPTION\n${p.description}\n\nHASHTAGS\n${p.hashtags.join(' ')}\n`
fs.writeFileSync(fichier('-publication.txt'), `${bloc('YOUTUBE SHORTS', youtube)}\n${bloc('TIKTOK', tiktok)}`)
console.log('Terminé :', sortie)
