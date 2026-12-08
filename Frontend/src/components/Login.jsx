import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { apiError } from '../api';
import { compteInactif, login as connecter, resendActivation } from '../services/authService';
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
  const [succes, setSucces] = useState('');
  const [compteNonActive, setCompteNonActive] = useState(false);
  const [renvoi, setRenvoi] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const retour = location.state?.from || '/articles';

  if (user) return <Navigate to={retour} replace />;

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur('');
    setSucces('');
    setEnvoi(true);
    try {
      const data = await connecter({ email: email.trim(), password });
      login(data.token, data.user);
      navigate(retour, { replace: true });
    } catch (error) {
      // Compte créé mais email d'activation non cliqué.
      setCompteNonActive(compteInactif(error));
      setErreur(apiError(error, 'Connexion impossible. Vérifiez vos identifiants.'));
    } finally {
      setEnvoi(false);
    }
  };

  // Renvoi de l'email d'activation (lien expiré ou email perdu).
  const renvoyerActivation = async () => {
    setErreur('');
    setSucces('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErreur('Indiquez d\'abord votre adresse email.');
      return;
    }
    setRenvoi(true);
    try {
      const data = await resendActivation(email.trim());
      setSucces(
        data?.message || 'Un nouvel email d\'activation vient d\'être envoyé.'
      );
    } catch (error) {
      setErreur(apiError(error, 'Impossible d\'envoyer l\'email pour le moment.'));
    } finally {
      setRenvoi(false);
    }
  };

  return (
    <AuthShell>
      <h1>Bon retour.</h1>
      <p>Connectez-vous pour retrouver votre panier et vos commandes.</p>

      {location.search.includes('activated=1') && (
        <div className="notice notice--success" style={{ marginBottom: 18 }}>
          <Icon name="check" size={17} />
          <span>Compte activé. Vous pouvez vous connecter.</span>
        </div>
      )}

      {location.state?.cree && (
        <div className="notice notice--success" style={{ marginBottom: 18 }}>
          <Icon name="check" size={17} />
          <span>
            {location.state.emailSent === false
              ? "Compte créé, mais l'email d'activation n'a pas pu être envoyé. Utilisez le bouton ci-dessous une fois connecté au réseau."
              : 'Compte créé. Consultez votre email pour activer le compte avant de vous connecter.'}
          </span>
        </div>
      )}

      {succes && (
        <div className="notice notice--success" style={{ marginBottom: 18 }} role="status">
          <Icon name="check" size={17} />
          <span>{succes}</span>
        </div>
      )}

      {erreur && (
        <div className="notice" style={{ marginBottom: 18 }} role="alert">
          <Icon name="alert" size={17} />
          <span>{erreur}</span>
        </div>
      )}

      {compteNonActive && (
        <p style={{ marginBottom: 18 }}>
          <button
            type="button"
            className="btn-line btn-block"
            onClick={renvoyerActivation}
            disabled={renvoi}
          >
            <Icon name="mail" size={17} />
            {renvoi ? 'Envoi…' : "Renvoyer l'email d'activation"}
          </button>
        </p>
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
        <Icon name="lock" size={15} /> Mot de passe chiffré, jeton de session de 24 heures.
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
