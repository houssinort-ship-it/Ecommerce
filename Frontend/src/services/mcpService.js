// Service qui appelle le serveur MCP depuis React
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { getToken } from "./authService";

// URL du serveur MCP.
// Ordre : VITE_MCP_URL > déduite de VITE_API_URL > même origine (/mcp) en
// production > http://localhost:4000/mcp en développement.
export function resolveMcpUrl() {
  if (import.meta.env.VITE_MCP_URL) return import.meta.env.VITE_MCP_URL;

  const apiUrl =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');

  return `${apiUrl.replace(/\/+$/, "").replace(/\/api$/, "")}/mcp`;
}

const MCP_URL = resolveMcpUrl();

// Jeton de l'utilisateur connecté, transmis au serveur MCP (Authorization).
// Le backend le propage ensuite aux routes /api protégées appelées par les tools.
export function mcpRequestInit() {
  const token = getToken();
  return token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
}

// Appelle une tool et renvoie le résultat sous forme d'objet JavaScript
export async function callTool(name, args = {}) {
  const client = new Client({ name: "frontend-ecommerce", version: "1.0.0" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL(MCP_URL), {
        requestInit: mcpRequestInit(),
      })
    );
    const result = await client.callTool({ name: name, arguments: args });

    if (result.isError) {
      throw new Error(result.content?.[0]?.text || `La tool ${name} a échoué`);
    }

    const text = result.content?.[0]?.text;
    if (text === undefined) return null;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  } finally {
    await client.close().catch(() => {});
  }
}
