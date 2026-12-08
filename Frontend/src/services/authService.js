// ============================================================
// Authentification : appels API + stockage de la session
// ------------------------------------------------------------
// Seul ce module touche au localStorage. Les composants passent par
// AuthContext ou par les fonctions exportées ici.
// ============================================================

import api from './api';

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

// Décode la partie « payload » d'un JWT (base64url) sans vérifier la
// signature : le serveur reste seul juge de la validité.
export function decoderJeton(token) {
  if (!token || typeof token !== 'string') return null;
  const parties = token.split('.');
  if (parties.length !== 3) return null;
  try {
    const base64 = parties[1].replace(/-/g, '+').replace(/_/g, '/');
    const complete = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const octets = Uint8Array.from(atob(complete), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(octets));
  } catch {
    return null;
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

// Jeton présent et non expiré (avec 30 s de marge).
export function isAuthenticated() {
  const payload = decoderJeton(getToken());
  if (!payload?.exp) return false;
  return payload.exp * 1000 > Date.now() + 30_000;
}

export function getUser() {
  if (!isAuthenticated()) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

// Enregistre la session renvoyée par /login.
export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function updateStoredUser(patch) {
  const actuel = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  if (!actuel) return null;
  const suivant = { ...actuel, ...patch };
  localStorage.setItem(USER_KEY, JSON.stringify(suivant));
  return suivant;
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// --- Appels API ---

export async function register({ nom, email, password }) {
  const { data } = await api.post('/auth/register', { nom, email, password });
  return data;
}

export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  if (data?.token) saveSession(data.token, data.user);
  return data;
}

export async function resendActivation(email) {
  const { data } = await api.post('/auth/resend-activation', { email });
  return data;
}

// Compte créé mais pas encore activé (403 ACCOUNT_INACTIVE).
export function compteInactif(error) {
  return error?.response?.status === 403 && error.response?.data?.code === 'ACCOUNT_INACTIVE';
}
