import axios from 'axios';

// URL de l'API configurable via .env (VITE_API_URL).
// - en développement : http://localhost:4000/api
// - en production : /api (même origine) si VITE_API_URL n'est pas défini.
const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');

const api = axios.create({ baseURL });

// Ajoute le token JWT à chaque requête si l'utilisateur est connecté
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Pages qui exigent une session : une fois le jeton refusé, on y renvoie
// vers /login. Les pages publiques restent consultables (simple bascule de
// l'état connecté via l'événement écouté par AuthContext).
const PAGES_PROTEGEES = /^\/(compte|commande|admin|catalogue-protege)(\/|$)/;

function sessionExpiree() {
  if (!localStorage.getItem('token')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event('kanz:auth-expired'));
  if (PAGES_PROTEGEES.test(window.location.pathname)) {
    window.location.assign('/login');
  }
}

// Code renvoyé par le backend quand le jeton ne vaut plus rien.
const CODES_JETON = ['TOKEN_INVALID', 'TOKEN_EXPIRED', 'ACCOUNT_INACTIVE', 'ACCOUNT_DISABLED'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    // 401 : jeton absent, invalide ou expiré. 403 : jeton refusé par le
    // serveur (code explicite uniquement — un 403 de rôle ne déconnecte pas).
    const jetonRefuse = status === 401 || (status === 403 && CODES_JETON.includes(code));
    if (jetonRefuse) sessionExpiree();
    return Promise.reject(error);
  }
);

// Message d'erreur lisible renvoyé par l'API, avec un repli.
export function apiError(error, fallback = 'Une erreur est survenue. Réessayez.') {
  return error?.response?.data?.message || fallback;
}

export default api;
