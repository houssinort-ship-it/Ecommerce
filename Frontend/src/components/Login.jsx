import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import api, { apiError } from '../api';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Icon } from './ui/Icon';
import AuthShell, { AuthFoot } from './layout/AuthShell';

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user } = useAuth();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [voir, setVoir] = useState(false);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const retour = location.state?.from || '/articles';

  if (user) return <Navigate to={retour} replace />;

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const res = await api.post('/auth/login', { email: email.trim(), password });
      login(res.data.token, res.data.user);
      navigate(retour, { replace: true });
    } catch (error) {
      setErreur(apiError(error, 'Connexion impossible. Vérifiez vos identifiants.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <AuthShell>
      <h1>Bon retour.</h1>
      <p>Connectez-vous pour retrouver votre panier et vos commandes.</p>

      {location.state?.cree && (
        <div className="notice notice--success" style={{ marginBottom: 18 }}>
          <Icon name="check" size={17} />
          <span>Compte créé. Connectez-vous avec votre mot de passe.</span>
        </div>
      )}

      {erreur && (
        <div className="notice" style={{ marginBottom: 18 }} role="alert">
          <Icon name="alert" size={17} />
          <span>{erreur}</span>
        </div>
      )}

      <form onSubmit={soumettre} noValidate>
        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Mot de passe</label>
          <div className="field-affix">
            <input
              id="login-password"
              type={voir ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setVoir((v) => !v)}
              aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            >
              <Icon name={voir ? 'eye-off' : 'eye'} size={17} />
            </button>
          </div>
        </div>

        <button type="submit" className="btn-solid btn-block" disabled={envoi}>
          {envoi ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>

      <p className="auth-shared">
        <Icon name="lock" size={15} /> Mot de passe chiffré, jeton de session de 7 jours.
      </p>

      <AuthFoot texte="Pas encore de compte ?" lien="Créer un compte" vers="/signup" />

      <p style={{ marginTop: 18 }}>
        <Link to="/articles" className="continue">
          <Icon name="arrow-left" size={15} /> Continuer sans compte
        </Link>
      </p>
    </AuthShell>
  );
}

export default Login;
