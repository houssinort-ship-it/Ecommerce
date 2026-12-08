import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Session restaurée depuis le stockage (jeton non expiré uniquement).
  const [user, setUser] = useState(() => authService.getUser());
  // Prêt d'emblée s'il n'y a aucun jeton à vérifier.
  const [ready, setReady] = useState(() => !authService.getToken());

  // Vérifie le jeton au chargement : la session survit au rafraîchissement
  // tant que le JWT est valide.
  useEffect(() => {
    if (!authService.getToken()) return;
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        authService.saveUser(res.data);
      })
      .catch(() => {
        // Le jeton est invalide : l'intercepteur axios a déjà nettoyé le stockage.
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  // Jeton expiré pendant la navigation
  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener('kanz:auth-expired', expire);
    return () => window.removeEventListener('kanz:auth-expired', expire);
  }, []);

  const login = useCallback((token, userData) => {
    authService.saveSession(token, userData);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  // Met à jour le profil sans reconnexion
  const updateUser = useCallback((patch) => {
    setUser((actuel) => {
      const suivant = { ...actuel, ...patch };
      authService.saveUser(suivant);
      return suivant;
    });
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, logout, updateUser }),
    [user, ready, login, logout, updateUser]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
