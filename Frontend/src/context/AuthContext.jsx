import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(false);

  // Vérifie le jeton au chargement : la session survit au rafraîchissement
  // tant que le JWT est valide.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setReady(true);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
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
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  // Met à jour le profil sans reconnexion
  const updateUser = useCallback((patch) => {
    setUser((actuel) => {
      const suivant = { ...actuel, ...patch };
      localStorage.setItem('user', JSON.stringify(suivant));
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
