// ============================================================
// Contexte d'authentification par requête pour les tools MCP
// ------------------------------------------------------------
// Le client MCP (frontend) peut envoyer le JWT de l'utilisateur :
//   Authorization: Bearer <token>
// app.js ouvre un contexte AsyncLocalStorage pour la requête ; apiFetch
// le relit et transmet le jeton aux routes protégées, sans modifier
// chaque tool individuellement.
// ============================================================

const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

// Exécute `fn` avec le jeton utilisateur courant (ou null).
function runWithAuth(token, fn) {
  return storage.run({ token: token || null }, fn);
}

// Jeton de la requête MCP en cours, ou null hors contexte.
function getToken() {
  return storage.getStore()?.token || null;
}

module.exports = { runWithAuth, getToken };
