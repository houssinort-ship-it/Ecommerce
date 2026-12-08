import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useFacets } from '../../hooks/useFacets';
import { Icon } from '../ui/Icon';

function initiales(nom = '') {
  return nom
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0].toUpperCase())
    .join('');
}

export default function Header() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { data: facets } = useFacets();
  const navigate = useNavigate();
  const location = useLocation();

  const [stuck, setStuck] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState('');
  const searchRef = useRef(null);

  const rayons = facets?.rayons || [];
  const epicerie = rayons.find((r) => /superette|épicerie|epicerie/i.test(r.nom));
  const nombre = cart.totalArticles || 0;
  const categorieActive = new URLSearchParams(location.search).get('categorie');
  const epicerieId = epicerie ? String(epicerie._id) : null;
  const boutiqueActive =
    location.pathname === '/articles' && categorieActive !== epicerieId;

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Menus fermés à chaque changement de page
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  // Le menu mobile et la recherche bloquent le défilement du fond
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const chercher = (e) => {
    e.preventDefault();
    const terme = q.trim();
    navigate(terme ? `/articles?q=${encodeURIComponent(terme)}` : '/articles');
    setSearchOpen(false);
  };

  const deconnecter = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className={`site-header${stuck ? ' is-stuck' : ''}`}>
        <div className="announce">
          <div className="shell announce-inner">
            <span>Livraison 7 DT, offerte dès 250 DT</span>
            <span className="dot" aria-hidden="true" />
            <span>Paiement à la livraison dans toute la Tunisie</span>
          </div>
        </div>

        <div className="shell header-inner">
          <button
            type="button"
            className="icon-button menu-toggle"
            aria-label="Ouvrir le menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" size={22} />
          </button>

          <Link to="/" className="brand" aria-label="KANZ, accueil">
            KANZ<span className="brand-mark">.</span>
            <small>Le grand magasin</small>
          </Link>

          <nav className="primary-nav" aria-label="Navigation principale">
            <Link to="/articles" className={boutiqueActive ? 'active' : undefined}>
              Boutique
            </Link>

            <div className="nav-drop">
              <button
                type="button"
                className="nav-trigger"
                aria-haspopup="true"
                onClick={() => navigate('/articles')}
              >
                Rayons <Icon name="chevron" size={14} />
              </button>
              <div className="nav-panel">
                {rayons.map((r) => (
                  <Link key={r._id} to={`/articles?categorie=${r._id}`}>
                    <span>{r.nom}</span>
                    <small>{r.count}</small>
                  </Link>
                ))}
                {rayons.length === 0 && (
                  <Link to="/articles">
                    <span>Tous les rayons</span>
                  </Link>
                )}
                <div className="nav-panel-foot">
                  <span>{facets?.total ?? ''} références au catalogue</span>
                  <Link to="/articles" className="link-arrow">
                    Tout voir <Icon name="arrow-right" size={15} />
                  </Link>
                </div>
              </div>
            </div>

            {epicerie ? (
              <Link
                to={`/articles?categorie=${epicerie._id}`}
                className={
                  categorieActive === epicerieId ? 'active' : undefined
                }
              >
                L&apos;épicerie
              </Link>
            ) : null}
            <NavLink to="/livraison">Livraison</NavLink>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-button search-trigger"
              aria-label="Rechercher un article"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <Icon name={searchOpen ? 'close' : 'search'} size={21} />
            </button>

            {user ? (
              <div className="nav-drop account-drop">
                <button
                  type="button"
                  className="icon-button account-trigger"
                  aria-haspopup="true"
                  aria-label={`Mon compte, ${user.nom}`}
                >
                  <span className="account-initial" aria-hidden="true">
                    {initiales(user.nom)}
                  </span>
                </button>
                <div className="nav-panel account-menu">
                  <div className="account-menu-head">
                    <strong>{user.nom}</strong>
                    <small>{user.email}</small>
                  </div>
                  <Link to="/compte">
                    <span>
                      <Icon name="user" size={16} /> Mon compte
                    </span>
                  </Link>
                  <Link to="/catalogue-protege">
                    <span>
                      <Icon name="grid" size={16} /> Catalogue protégé
                    </span>
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin/utilisateurs">
                      <span>
                        <Icon name="lock" size={16} /> Administrer
                      </span>
                    </Link>
                  )}
                  <button type="button" onClick={deconnecter}>
                    <Icon name="logout" size={16} /> Se déconnecter
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" className="icon-button" aria-label="Se connecter">
                <Icon name="user" size={21} />
              </Link>
            )}

            <Link
              to="/panier"
              className="icon-button cart-link"
              aria-label={`Panier, ${nombre} article${nombre > 1 ? 's' : ''}`}
            >
              <Icon name="bag" size={21} />
              {nombre > 0 && (
                <span className="cart-count" key={nombre}>
                  {nombre > 99 ? '99+' : nombre}
                </span>
              )}
            </Link>
          </div>
        </div>

        {searchOpen && (
          <div className="search-panel">
            <div className="shell">
              <form className="search-form" onSubmit={chercher} role="search">
                <label htmlFor="recherche-site" className="visually-hidden">
                  Rechercher un article
                </label>
                <input
                  ref={searchRef}
                  id="recherche-site"
                  className="input"
                  type="search"
                  placeholder="Un téléviseur, un café, des haltères…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <button type="submit" className="btn-solid">
                  Chercher <Icon name="arrow-right" size={17} className="arrow" />
                </button>
              </form>
              {rayons.length > 0 && (
                <div className="search-suggestions">
                  <span className="visually-hidden">Rayons populaires :</span>
                  {rayons.slice(0, 4).map((r) => (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => navigate(`/articles?categorie=${r._id}`)}
                    >
                      {r.nom}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {menuOpen && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobile-menu-top">
            <Link to="/" className="brand">
              KANZ<span className="brand-mark">.</span>
            </Link>
            <button
              type="button"
              className="icon-button"
              aria-label="Fermer le menu"
              onClick={() => setMenuOpen(false)}
            >
              <Icon name="close" size={22} />
            </button>
          </div>

          <nav aria-label="Navigation mobile">
            <Link to="/articles">
              Boutique <small>Tout le catalogue</small>
            </Link>
            <Link to="/panier">
              Panier <small>{nombre} article{nombre > 1 ? 's' : ''}</small>
            </Link>
            <Link to={user ? '/compte' : '/login'}>
              {user ? 'Mon compte' : 'Connexion'}{' '}
              <small>{user ? user.nom : 'Se connecter'}</small>
            </Link>
            {user && (
              <Link to="/catalogue-protege">
                Catalogue protégé <small>Réservé aux comptes</small>
              </Link>
            )}
          </nav>

          <div className="mobile-menu-rayons">
            <p>Rayons</p>
            {rayons.map((r) => (
              <Link key={r._id} to={`/articles?categorie=${r._id}`}>
                {r.nom} <small>{r.count}</small>
              </Link>
            ))}
          </div>

          <div className="mobile-menu-foot">
            <Link to="/articles" className="btn-solid">
              Parcourir la boutique <Icon name="arrow-right" size={17} />
            </Link>
            {user ? (
              <button type="button" className="btn-line" onClick={deconnecter}>
                <Icon name="logout" size={17} /> Se déconnecter
              </button>
            ) : (
              <Link to="/signup" className="btn-line">
                Créer un compte
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
