// ============================================================
// Client MCP : dialogue avec le serveur MCP du backend (POST /mcp)
// Utilisé par l'agent IA du frontend : listerTools() + executerTool()
// ============================================================

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { resolveMcpUrl } from "./mcpService";
import { getToken } from "./authService";

// URL du serveur MCP (déduite de VITE_API_URL, ou VITE_MCP_URL)
const MCP_URL = resolveMcpUrl();

// Ouvre une connexion, exécute action(client), puis ferme la connexion
const avecClient = async (action) => {
  const client = new Client({ name: "frontend-ecommerce", version: "1.0.0" });
  // Le jeton de l'utilisateur connecté accompagne l'appel MCP ; le backend
  // le transmet aux tools qui interrogent des routes protégées.
  const token = getToken();
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      requestInit: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    })
  );
  try {
    return await action(client);
  } finally {
    await client.close().catch(() => {});
  }
};

// Liste des tools : [{ name, description, inputSchema }, ...]
export const listerTools = () =>
  avecClient(async (client) => (await client.listTools()).tools);

// Exécute une tool et renvoie son résultat (objet JSON ou { message })
export const executerTool = (nom, args) =>
  avecClient(async (client) => {
    const resultat = await client.callTool({ name: nom, arguments: args ?? {} });
    const texte = resultat.content?.[0]?.text;

    if (resultat.isError) {
      throw new Error(texte || `La tool ${nom} a échoué`);
    }
    if (texte === undefined) return null;

    try {
      return JSON.parse(texte);
    } catch {
      return { message: texte };
    }
  });
