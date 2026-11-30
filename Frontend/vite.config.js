import fs from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// ------------------------------------------------------------
// Route POST /api/gemini-key : le composant ApiKeyGemini envoie la clé
// saisie, on l'écrit dans le fichier .env (Vite redémarre et recharge
// la page). Les autres variables du .env sont conservées.
// ------------------------------------------------------------
const FICHIER_ENV = '.env'

const ecrireCle = (cle) => {
  const ligne = `GEMINI_API_KEY=${cle}`
  let contenu = ''
  try {
    contenu = fs.readFileSync(FICHIER_ENV, 'utf8')
  } catch {
    contenu = ''
  }

  const lignes = contenu.split(/\r?\n/)
  const index = lignes.findIndex((l) => l.trim().startsWith('GEMINI_API_KEY='))
  if (index >= 0) lignes[index] = ligne
  else lignes.push(ligne)

  fs.writeFileSync(FICHIER_ENV, lignes.filter((l, i) => l !== '' || i > 0).join('\n').trimEnd() + '\n')
}

const enregistrerCle = {
  name: 'enregistrer-cle-gemini',
  configureServer(server) {
    server.middlewares.use('/api/gemini-key', (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405
        return res.end('Method Not Allowed')
      }
      let body = ''
      req.on('data', (morceau) => (body += morceau))
      req.on('end', () => {
        try {
          const cle = String(JSON.parse(body || '{}').cle ?? '').trim()
          if (!cle) {
            res.statusCode = 400
            return res.end('Clé vide')
          }
          ecrireCle(cle)
          res.end('ok')
        } catch {
          res.statusCode = 400
          res.end('Corps JSON invalide')
        }
      })
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), enregistrerCle],
  // les variables GEMINI_... du .env sont lisibles avec import.meta.env
  envPrefix: ['VITE_', 'GEMINI_'],
})
