import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import api, { apiError } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Icon } from '../components/ui/Icon';
import { formatDate, formatPrix, imageUrl, statutCommande } from '../lib/format';

function initiales(nom = '') {
  return nom
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0].toUpperCase())
    .join('');
}

const ONGLETS = [
  ['compte', 'Mes informations', 'user'],
  ['commandes', 'Mes commandes', 'box'],
  ['securite', 'Mot de passe', 'lock'],
];

const ONGLET_ADMIN = ['admin', 'Catalogue', 'grid'];

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const estAdmin = user?.role === 'admin';
  const onglets = estAdmin ? [...ONGLETS, ONGLET_ADMIN] : ONGLETS;

  const ongletDemande = params.get('onglet');
  const onglet = onglets.some(([id]) => id === ongletDemande) ? ongletDemande : 'compte';

  const [profil, setProfil] = useState({
    nom: user?.nom || '',
    email: user?.email || '',
  });
  const [motsDePasse, setMotsDePasse] = useState({
    currentPassword: '',
    newPassword: '',
    confirm: '',
  });
  const [erreurs, setErreurs] = useState({});
  const [envoi, setEnvoi] = useState(false);
  const [commandes, setCommandes] = useState([]);
  const [chargementCommandes, setChargementCommandes] = useState(true);
  const [catalogue, setCatalogue] = useState([]);
  const [chargementCatalogue, setChargementCatalogue] = useState(false);

  useEffect(() => {
    setProfil({ nom: user?.nom || '', email: user?.email || '' });
  }, [user]);

  useEffect(() => {
    let vivant = true;
    setChargementCommandes(true);
    api
      .get('/orders')
      .then((res) => vivant && setCommandes(res.data))
      .catch(() => vivant && setCommandes([]))
      .finally(() => vivant && setChargementCommandes(false));
    return () => {
      vivant = false;
    };
  }, []);

  // Le catalogue administratif n'est chargé que lorsque l'onglet est ouvert.
  useEffect(() => {
    if (!estAdmin || onglet !== 'admin') return undefined;
    let vivant = true;
    setChargementCatalogue(true);
    api
      .get('/articles', { params: { limit: 500, sort: 'recent' } })
      .then((res) => vivant && setCatalogue(res.data))
      .catch(() => vivant && toast.error('Impossible de charger le catalogue'))
      .finally(() => vivant && setChargementCatalogue(false));
    return () => {
      vivant = false;
    };
  }, [estAdmin, onglet, toast]);

  const supprimerArticle = async (article) => {
    if (
      !window.confirm(
        `Supprimer définitivement « ${article.designation} » du catalogue ?`
      )
    ) {
      return;
    }
    try {
      await api.delete('/articles/' + article._id);
      setCatalogue((liste) => liste.filter((a) => a._id !== article._id));
      toast.success(`« ${article.designation} » supprimé`);
    } catch (error) {
      toast.error(apiError(error, 'Suppression impossible'));
    }
  };

  const changerOnglet = (id) => {
    const suivant = new URLSearchParams(params);
    suivant.set('onglet', id);
    setParams(suivant, { replace: true });
  };

  const enregistrerProfil = async (e) => {
    e.preventDefault();
    const trouvees = {};
    if (profil.nom.trim().length < 2) trouvees.nom = 'Le nom doit contenir au moins 2 caractères.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(profil.email.trim()))
      trouvees.email = 'Adresse email invalide.';
    setErreurs(trouvees);
    if (Object.keys(trouvees).length) return;

    setEnvoi(true);
    try {
      const res = await api.put('/auth/me', {
        nom: profil.nom.trim(),
        email: profil.email.trim(),
      });
      updateUser({ nom: res.data.nom, email: res.data.email });
      toast.success('Profil mis à jour');
    } catch (error) {
      toast.error(apiError(error, 'Impossible de mettre à jour le profil'));
    } finally {
      setEnvoi(false);
    }
  };

  const changerMotDePasse = async (e) => {
    e.preventDefault();
    const trouvees = {};
    if (!motsDePasse.currentPassword)
      trouvees.currentPassword = 'Saisissez votre mot de passe actuel.';
    if (motsDePasse.newPassword.length < 8)
      trouvees.newPassword = 'Le nouveau mot de passe doit contenir 8 caractères minimum.';
    if (motsDePasse.newPassword !== motsDePasse.confirm)
      trouvees.confirm = 'Les deux mots de passe ne correspondent pas.';
    setErreurs(trouvees);
    if (Object.keys(trouvees).length) return;

    setEnvoi(true);
    try {
      await api.put('/auth/password', {
        currentPassword: motsDePasse.currentPassword,
        newPassword: motsDePasse.newPassword,
      });
      setMotsDePasse({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Mot de passe mis à jour');
    } catch (error) {
      toast.error(apiError(error, 'Impossible de modifier le mot de passe'));
    } finally {
      setEnvoi(false);
    }
  };

  const deconnecter = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="shell">
      <div className="page-head">
        <h1>Mon compte</h1>
        <p>Vos coordonnées, vos commandes et votre mot de passe.</p>
      </div>

      <div className="account-layout">
        <aside className="account-card">
          <div className="account-identity">
            <span className="avatar" aria-hidden="true">
              {initiales(user?.nom)}
            </span>
            <div>
              <h2>{user?.nom}</h2>
              <p>{user?.email}</p>
              {estAdmin && <span className="pill pill--admin">Administrateur</span>}
            </div>
          </div>

          <nav className="account-nav" aria-label="Sections du compte">
            {onglets.map(([id, libelle, icone]) => (
              <button
                key={id}
                type="button"
                aria-current={onglet === id}
                onClick={() => changerOnglet(id)}
              >
                <Icon name={icone} size={17} /> {libelle}
              </button>
            ))}
          </nav>

          <button type="button" className="account-logout" onClick={deconnecter}>
            <Icon name="logout" size={17} /> Se déconnecter
          </button>
        </aside>

        <section className="account-panel">
          {onglet === 'compte' && (
            <>
              <h1>Mes informations</h1>
              <p className="lede">
                Le nom et l&apos;email servent à identifier vos commandes. Ils
                n&apos;apparaissent jamais publiquement.
              </p>
              <form className="account-form" onSubmit={enregistrerProfil} noValidate>
                <div className="row-2">
                  <div className="field">
                    <label htmlFor="profil-nom">Nom complet</label>
                    <input
                      id="profil-nom"
                      autoComplete="name"
                      value={profil.nom}
                      onChange={(e) => setProfil((p) => ({ ...p, nom: e.target.value }))}
                      aria-invalid={Boolean(erreurs.nom)}
                    />
                    {erreurs.nom && <p className="field-error">{erreurs.nom}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="profil-email">Email</label>
                    <input
                      id="profil-email"
                      type="email"
                      autoComplete="email"
                      value={profil.email}
                      onChange={(e) => setProfil((p) => ({ ...p, email: e.target.value }))}
                      aria-invalid={Boolean(erreurs.email)}
                    />
                    {erreurs.email && <p className="field-error">{erreurs.email}</p>}
                  </div>
                </div>
                <footer>
                  <button type="submit" className="btn-solid" disabled={envoi}>
                    {envoi ? 'Enregistrement…' : 'Enregistrer les modifications'}
                  </button>
                  <span className="account-hint">
                    {user?.createdAt
                      ? `Compte créé le ${formatDate(user.createdAt)}`
                      : 'Vos données restent privées.'}
                  </span>
                </footer>
              </form>
            </>
          )}

          {onglet === 'commandes' && (
            <>
              <h1>Mes commandes</h1>
              <p className="lede">
                Chaque commande est payée à la livraison. Le statut est mis à jour par
                la maison.
              </p>

              {chargementCommandes ? (
                <div className="orders">
                  {[0, 1].map((i) => (
                    <div className="skeleton" key={i} style={{ height: 74 }} />
                  ))}
                </div>
              ) : commandes.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <Icon name="box" size={24} />
                  </span>
                  <h2>Aucune commande pour l&apos;instant.</h2>
                  <p>
                    Vos futures commandes apparaîtront ici, avec leur numéro et leur
                    statut.
                  </p>
                  <Link to="/articles" className="btn-solid">
                    Commencer les achats <Icon name="arrow-right" size={17} />
                  </Link>
                </div>
              ) : (
                <div className="orders">
                  {commandes.map((commande) => (
                    <details className="order-item" key={commande._id}>
                      <summary>
                        <div className="order-item-id">
                          <strong>{commande.numero}</strong>
                          <span>
                            {formatDate(commande.createdAt)} ·{' '}
                            {commande.items.length} article
                            {commande.items.length > 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="order-item-meta">
                          <span
                            className={`pill${
                              commande.statut === 'en_attente' ? ' pill--wait' : ''
                            }`}
                          >
                            {statutCommande(commande.statut)}
                          </span>
                          <span className="price">{formatPrix(commande.total)}</span>
                          <Icon name="chevron" size={16} />
                        </div>
                      </summary>

                      <div className="order-item-body">
                        <div className="order-lines">
                          {commande.items.map((line, index) => (
                            <div
                              className="order-line"
                              key={`${commande._id}-${index}`}
                            >
                              <img src={imageUrl(line.imageart, 120)} alt="" loading="lazy" />
                              <div>
                                <p>{line.designation}</p>
                                <small>
                                  {line.quantite} × {formatPrix(line.prix)}
                                </small>
                              </div>
                              <b>{formatPrix(line.quantite * line.prix)}</b>
                            </div>
                          ))}
                        </div>
                        <p className="order-address">
                          Livré à {commande.adresse?.nom} — {commande.adresse?.adresse},{' '}
                          {commande.adresse?.codePostal} {commande.adresse?.ville}
                        </p>
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </>
          )}

          {onglet === 'admin' && estAdmin && (
            <>
              <div className="admin-head" style={{ marginBottom: 20 }}>
                <div>
                  <h1>Catalogue</h1>
                  <p className="lede" style={{ marginBottom: 0 }}>
                    Ajoutez, modifiez ou retirez les articles. Cet onglet n&apos;est
                    visible que pour les administrateurs.
                  </p>
                </div>
                <div className="admin-head-actions">
                  <Link to="/admin/utilisateurs" className="btn-line">
                    <Icon name="user" size={17} /> Gérer les utilisateurs
                  </Link>
                  <Link to="/addArticle" className="btn-solid">
                    <Icon name="plus" size={17} /> Ajouter un article
                  </Link>
                </div>
              </div>

              {chargementCatalogue ? (
                <div className="skeleton" style={{ height: 260, borderRadius: 14 }} />
              ) : catalogue.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">
                    <Icon name="box" size={24} />
                  </span>
                  <h2>Le catalogue est vide.</h2>
                  <p>Ajoutez un premier article pour le voir apparaître ici.</p>
                  <Link to="/addArticle" className="btn-solid">
                    Ajouter un article
                  </Link>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Référence</th>
                        <th>Article</th>
                        <th>Prix</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catalogue.map((article) => (
                        <tr key={article._id}>
                          <td>{article.reference}</td>
                          <td>
                            <div className="admin-article">
                              <img
                                src={imageUrl(article.imageart, 80)}
                                alt=""
                                loading="lazy"
                              />
                              <span>{article.designation}</span>
                            </div>
                          </td>
                          <td>{formatPrix(article.prix)}</td>
                          <td>{article.qtestock ?? 0}</td>
                          <td>
                            <div className="admin-row-actions">
                              <Link
                                to={`/editArticle/${article._id}`}
                                className="btn-quiet btn-sm"
                              >
                                Modifier
                              </Link>
                              <button
                                type="button"
                                className="btn-quiet btn-sm admin-delete"
                                onClick={() => supprimerArticle(article)}
                              >
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {onglet === 'securite' && (
            <>
              <h1>Mot de passe</h1>
              <p className="lede">
                Choisissez un mot de passe d&apos;au moins 8 caractères, différent de
                celui utilisé ailleurs.
              </p>
              <form className="account-form" onSubmit={changerMotDePasse} noValidate>
                <div className="field">
                  <label htmlFor="mdp-actuel">Mot de passe actuel</label>
                  <input
                    id="mdp-actuel"
                    type="password"
                    autoComplete="current-password"
                    value={motsDePasse.currentPassword}
                    onChange={(e) =>
                      setMotsDePasse((m) => ({ ...m, currentPassword: e.target.value }))
                    }
                    aria-invalid={Boolean(erreurs.currentPassword)}
                  />
                  {erreurs.currentPassword && (
                    <p className="field-error">{erreurs.currentPassword}</p>
                  )}
                </div>
                <div className="row-2">
                  <div className="field">
                    <label htmlFor="mdp-nouveau">Nouveau mot de passe</label>
                    <input
                      id="mdp-nouveau"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={motsDePasse.newPassword}
                      onChange={(e) =>
                        setMotsDePasse((m) => ({ ...m, newPassword: e.target.value }))
                      }
                      aria-invalid={Boolean(erreurs.newPassword)}
                    />
                    {erreurs.newPassword && (
                      <p className="field-error">{erreurs.newPassword}</p>
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="mdp-confirm">Confirmer</label>
                    <input
                      id="mdp-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={motsDePasse.confirm}
                      onChange={(e) =>
                        setMotsDePasse((m) => ({ ...m, confirm: e.target.value }))
                      }
                      aria-invalid={Boolean(erreurs.confirm)}
                    />
                    {erreurs.confirm && <p className="field-error">{erreurs.confirm}</p>}
                  </div>
                </div>
                <footer>
                  <button type="submit" className="btn-solid" disabled={envoi}>
                    {envoi ? 'Mise à jour…' : 'Mettre à jour le mot de passe'}
                  </button>
                </footer>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
