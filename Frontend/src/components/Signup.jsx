import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { apiError } from '../api';
import { register } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { Icon } from './ui/Icon';
import AuthShell, { AuthFoot } from './layout/AuthShell';

function Signup() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [voir, setVoir] = useState(false);
  const [erreurs, setErreurs] = useState({});
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  if (user) return <Navigate to="/compte" replace />;

  const soumettre = async (e) => {
    e.preventDefault();
    const trouvees = {};
    if (nom.trim().length < 2) trouvees.nom = 'Indiquez votre nom complet.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()))
      trouvees.email = 'Adresse email invalide.';
    if (password.length < 8)
      trouvees.password = 'Le mot de passe doit contenir au moins 8 caractères.';
    if (password !== confirm)
      trouvees.confirm = 'Les deux mots de passe ne correspondent pas.';
    setErreurs(trouvees);
    setErreur('');
    if (Object.keys(trouvees).length) return;

    setEnvoi(true);
    try {
      const data = await register({
        nom: nom.trim(),
        email: email.trim(),
        password,
      });
      navigate('/login', {
        replace: true,
        state: { cree: true, email: email.trim(), emailSent: data?.emailSent !== false },
      });
    } catch (error) {
      setErreur(apiError(error, 'Inscription impossible. Réessayez.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <AuthShell>
      <h1>Ouvrir un compte.</h1>
      <p>Un compte, un panier, un historique de commandes — et rien de plus.</p>
      {erreur && (
        <div className="notice" style={{ marginBottom: 18 }} role="alert">
          <Icon name="alert" size={17} />
          <span>{erreur}</span>
        </div>
      )}

      <form onSubmit={soumettre} noValidate>
        <div className="field">
          <label htmlFor="signup-nom">Nom complet</label>
          <input
            id="signup-nom"
            autoComplete="name"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            aria-invalid={Boolean(erreurs.nom)}
            required
          />
          {erreurs.nom && <p className="field-error">{erreurs.nom}</p>}
        </div>

        <div className="field">
          <label htmlFor="signup-email">Email</label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(erreurs.email)}
            required
          />
          {erreurs.email && <p className="field-error">{erreurs.email}</p>}
        </div>

        <div className="field">
          <label htmlFor="signup-password">Mot de passe</label>
          <div className="field-affix">
            <input
              id="signup-password"
              type={voir ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(erreurs.password)}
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
          {erreurs.password ? (
            <p className="field-error">{erreurs.password}</p>
          ) : (
            <p className="hint">8 caractères minimum.</p>
          )}
        </div>

        <div className="field">
          <label htmlFor="signup-confirm">Confirmer le mot de passe</label>
          <input
            id="signup-confirm"
            type={voir ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={Boolean(erreurs.confirm)}
            required
          />
          {erreurs.confirm && <p className="field-error">{erreurs.confirm}</p>}
        </div>

        <button type="submit" className="btn-solid btn-block" disabled={envoi}>
          {envoi ? 'Création du compte…' : 'Créer mon compte'}
        </button>
      </form>

      <p className="hint" style={{ marginTop: 12 }}>
        Un email d&apos;activation vous sera envoyé : le compte devient actif après le
        clic sur le lien qu&apos;il contient.
      </p>

      <p className="auth-shared">
        <Icon name="lock" size={15} /> Mot de passe chiffré avec bcrypt, jamais lisible
        par la maison.
      </p>

      <AuthFoot texte="Déjà un compte ?" lien="Se connecter" vers="/login" />
    </AuthShell>
  );
}

export default Signup;
