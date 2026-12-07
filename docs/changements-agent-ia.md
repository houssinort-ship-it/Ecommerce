# Revue des changements — Agent IA frontend

Commit : `b7de1c0` — branche `main`, poussé sur `origin/main`.
Base : `ad5ba6e` (scripts d'export/import Atlas).

```
18 fichiers modifiés, 1177 insertions(+), 2 suppressions(-)
```

---

## 1. Architecture après l'atelier

```
Page React (PromptMCP + tools de la page)
        │ prompt + déclarations de tools
        ▼
services/agentIA.js  (boucle 5 tours max)
        │                        ▲
        │ functionCall            │ functionResponse
        ▼                        │
  Gemini gemini-3.5-flash ───────┘
        │ nom de la tool + arguments
        ▼
services/mcpClient.js  ──POST /mcp──►  Backend Express
                                        └─ tools MCP → API REST → MongoDB
```

Le backend ne contient aucun appel de modèle : API REST + serveur MCP uniquement.

---

## 2. Nouveaux fichiers

| Fichier | Lignes | Rôle |
| --- | --- | --- |
| `Frontend/src/services/mcpClient.js` | 44 | `listerTools()` / `executerTool()` : une connexion MCP ouverte puis fermée par appel |
| `Frontend/src/services/agentIA.js` | 181 | Boucle agent, repli de modèles, historique, messages d'erreur lisibles |
| `Frontend/src/components/ia-mcp/PromptMCP.jsx` | 189 | Composant commun : prompt, conversation, badges de tools, réponse, tableau, bouton Effacer |
| `Frontend/src/components/ia-mcp/CategoriesMCP.jsx` | 21 | Page IA-MCP Catégories (5 tools) |
| `Frontend/src/components/ia-mcp/ScategoriesMCP.jsx` | 27 | Page IA-MCP S/Catégories (6 tools) |
| `Frontend/src/components/ia-mcp/ArticlesMCP.jsx` | 31 | Page IA-MCP Articles (10 tools, écriture incluse) |
| `Frontend/src/components/ia-mcp/agent.css` | 33 | Apparition d'un échange, appui sur bouton, `prefers-reduced-motion` |
| `Frontend/src/components/ListarticlesIA.jsx` | 27 | Articles IA en lecture seule (6 tools) → `/articleIA` |
| `Frontend/src/components/ApiKeyGemini.jsx` | 40 | Saisie de la clé Gemini dans le menu → `POST /api/gemini-key` |
| `Frontend/.env` | — | **Non versionné** (ignoré) : contient la clé locale |

## 3. Fichiers modifiés

| Fichier | Changement |
| --- | --- |
| `Frontend/src/App.jsx` | +4 imports, +4 routes |
| `Frontend/src/Menu.jsx` | Lien « Articles IA », menu déroulant « IA-MCP », zone clé Gemini |
| `Frontend/vite.config.js` | `envPrefix: ['VITE_', 'GEMINI_']` + plugin `POST /api/gemini-key` |
| `Frontend/src/services/mcpService.js` | `resolveMcpUrl` exportée (1 mot) |
| `Frontend/package.json` | `@google/genai ^3.6.1` |
| `Frontend/package-lock.json` | +441 lignes |
| `Frontend/.gitignore` | ajout de `.env` |
| `Frontend/.env.example` | documente la variable de clé + `GEMINI_MODEL` |
| `Frontend/README.md` | section « Agent IA frontend » |

---

## 4. Diffs des fichiers existants

### `Frontend/src/App.jsx`

```diff
@@ imports
+import ListarticlesIA from './components/ListarticlesIA';
+import CategoriesMCP from './components/ia-mcp/CategoriesMCP';
+import ScategoriesMCP from './components/ia-mcp/ScategoriesMCP';
+import ArticlesMCP from './components/ia-mcp/ArticlesMCP';

@@ dans <Routes>
+<Route path="/articleIA" element={<ListarticlesIA />} />
+<Route path="/ia-mcp/categories" element={<CategoriesMCP />} />
+<Route path="/ia-mcp/scategories" element={<ScategoriesMCP />} />
+<Route path="/ia-mcp/articles" element={<ArticlesMCP />} />
```

### `Frontend/src/Menu.jsx`

```diff
@@ menu de gauche
+<li className="nav-item">
+  <NavLink className="nav-link" to="/articleIA">Articles IA</NavLink>
+</li>
+{/* Menu IA-MCP : chaque page possède son propre agent IA */}
+<li className="nav-item dropdown">
+  <a className="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown">IA-MCP</a>
+  <ul className="dropdown-menu">
+    <li><Link className="dropdown-item" to="/ia-mcp/categories">Categories</Link></li>
+    <li><Link className="dropdown-item" to="/ia-mcp/scategories">S/Catégories</Link></li>
+    <li><Link className="dropdown-item" to="/ia-mcp/articles">Articles</Link></li>
+  </ul>
+</li>

@@ côté droit
+{/* Clé API Gemini : écrite dans le fichier .env du frontend */}
+<li className="nav-item me-lg-3 my-2 my-lg-0">
+  <ApiKeyGemini />
+</li>
```

### `Frontend/src/services/mcpService.js`

```diff
-function resolveMcpUrl() {
+export function resolveMcpUrl() {
```

### `Frontend/vite.config.js` (extrait)

```js
const ecrireCle = (cle) => {
  const ligne = `GEMINI_API_KEY=${cle}`
  let contenu = ''
  try { contenu = fs.readFileSync('.env', 'utf8') } catch { contenu = '' }
  const lignes = contenu.split(/\r?\n/)
  const index = lignes.findIndex((l) => l.trim().startsWith('GEMINI_API_KEY='))
  if (index >= 0) lignes[index] = ligne     // remplace la clé
  else lignes.push(ligne)                   // ou l'ajoute
  fs.writeFileSync('.env', lignes.join('\n'))   // autres variables conservées
}

export default defineConfig({
  plugins: [react(), enregistrerCle],
  envPrefix: ['VITE_', 'GEMINI_'],
})
```

---

## 5. Points clés de `agentIA.js`

```js
const MODELES = [
  import.meta.env.GEMINI_MODEL,   // forcé depuis .env si défini
  "gemini-3.5-flash",             // défaut (2.5-flash n'est plus disponible)
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
].filter(Boolean);

export const executerAgent = async (prompt, tools, historique = []) => {
  const contents = [...historique, { role: "user", parts: [{ text: prompt }] }];
  const etapes = [];

  for (let tour = 0; tour < 5; tour++) {
    const response = await appelerModele();       // repli sur 404 / 429 / 503
    if (!response.functionCalls?.length) {
      return { reponse: response.text, etapes, historique: tronquer(contents) };
    }
    contents.push(response.candidates[0].content);  // réponse complète (thought signatures)
    const resultats = [];
    for (const { id, name, args } of response.functionCalls) {
      const data = await executerTool(name, args);
      etapes.push({ tool: name, arguments: args, data });
      resultats.push({ functionResponse: { id, name, response: { result: data } } });
    }
    contents.push({ role: "user", parts: resultats });
  }
};
```

Détails ajoutés pendant la mise au point :

- `sansSchema()` retire la clé `$schema` des JSON Schemas de zod (refusée par Gemini).
- `modeleIndisponible()` + `messageClair()` : repli automatique et messages lisibles
  (quota 5 req/min en offre gratuite, clé invalide, aucun modèle disponible).
- `tronquer()` : l'historique renvoyé au modèle est limité aux 12 derniers messages
  et commence toujours par une question utilisateur.

---

## 6. Vérifier soi-même

```bash
git show --stat b7de1c0                          # fichiers du commit
git show b7de1c0                                 # diff complet
git show b7de1c0 -- Frontend/src/services/agentIA.js
git log --oneline -5
git ls-tree -r --name-only b7de1c0 | grep -E '\.env$'   # doit ne rien afficher
```

---

## 7. Ce qui n'est pas versionné

- `Frontend/.env` : clé Gemini locale, ignorée par git (`.gitignore`).
- `Frontend/dist/` : build local, reconstruit par Vercel.

Sur Vercel, sans variable d'environnement Gemini, la page répond
« Clé API Gemini manquante : saisissez-la dans le menu ».
