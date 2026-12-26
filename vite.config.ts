import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Regroupe le code et le style dans index.html, pour que l'application
 * s'ouvre d'un double-clic, sans serveur ni installation.
 */
function fichierUnique(): Plugin {
  return {
    name: 'fichier-unique',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle['index.html']
      if (page?.type !== 'asset') throw new Error('index.html introuvable')
      let html = String(page.source)

      for (const [nom, fichier] of Object.entries(bundle)) {
        if (nom === 'index.html') continue
        const avant = html
        if (fichier.type === 'chunk') {
          const code = fichier.code.replace(/<\/script/gi, '<\\/script')
          html = html.replace(
            new RegExp(`<script[^>]*src="[^"]*${nom}"[^>]*></script>`),
            () => `<script type="module">${code}</script>`,
          )
        } else if (nom.endsWith('.css')) {
          html = html.replace(
            new RegExp(`<link[^>]*href="[^"]*${nom}"[^>]*>`),
            () => `<style>${String(fichier.source)}</style>`,
          )
        }
        if (html === avant) throw new Error(`Fichier non intégré à la page : ${nom}`)
        delete bundle[nom]
      }
      page.source = html
    },
  }
}

export default defineConfig({
  plugins: [react(), fichierUnique()],
})
