# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

---

## Agent IA frontend (Gemini + tools MCP)

L'agent vit entièrement dans le frontend : chaque page interroge le modèle
`gemini-2.5-flash`, qui choisit les tools MCP à exécuter, puis rédige la réponse.

| Fichier | Rôle |
| --- | --- |
| `.env` | `GEMINI_API_KEY=...` (modifiable depuis le menu, champ « Clé API Gemini ») |
| `vite.config.js` | `envPrefix: ['VITE_', 'GEMINI_']` + route `POST /api/gemini-key` qui réécrit `.env` |
| `src/services/mcpClient.js` | Client MCP : `listerTools()`, `executerTool()` |
| `src/services/agentIA.js` | Boucle de l'agent : 5 tours max modèle → tools → modèle (modèle `GEMINI_MODEL`, défaut `gemini-3.5-flash`) |
| `src/components/ApiKeyGemini.jsx` | Saisie de la clé API dans le menu |
| `src/components/ia-mcp/PromptMCP.jsx` | Composant commun : prompt, tools utilisées, réponse, tableau |
| `src/components/ia-mcp/*MCP.jsx` | Les trois pages IA-MCP (Catégories, S/Catégories, Articles) |
| `src/components/ListarticlesIA.jsx` | Articles IA (lecture seule) → `/articleIA` |

Démarrage : `npm start` dans `backend` (port 4000, MongoDB requis) puis
`npm run dev` dans `frontend` (http://localhost:5173). Ouvrir le menu **IA-MCP**
et poser une question, par exemple « Quelles sont les sous-catégories de la
catégorie Informatique ? ».

> La route `/api/gemini-key` n'existe qu'avec `npm run dev`. Après
> `npm run build`, la clé est copiée dans le JavaScript envoyé au navigateur :
> acceptable pour un projet de cours, pas pour un site public.
