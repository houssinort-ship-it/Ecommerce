import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useFacets } from '../../hooks/useFacets';
import { Icon } from '../ui/Icon';

export default function Footer() {
  const { user } = useAuth();
  const { data: facets } = useFacets();

  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand">
              KANZ<span className="brand-mark">.</span>
            </Link>
            <p>
              Un grand magasin à taille humaine : l&apos;électronique, l&apos;informatique,
              le sport, la beauté et l&apos;épicerie réunis sous un même toit.
            </p>
            <div className="footer-contact">
              <a href="mailto:bonjour@kanz.example">
                <Icon name="mail" size={16} /> bonjour@kanz.example
              </a>
              <p style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Icon name="pin" size={16} /> Sfax, Tunisie
              </p>
            </div>
          </div>

          <div>
            <h3>Boutique</h3>
            <ul>
              {(facets?.rayons || []).slice(0, 5).map((r) => (
                <li key={r._id}>
                  <Link to={`/articles?categorie=${r._id}`}>{r.nom}</Link>
                </li>
              ))}
              <li>
                <Link to="/articles">Tout le catalogue</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Compte</h3>
            <ul>
              {user ? (
                <>
                  <li>
                    <Link to="/compte">Mon profil</Link>
                  </li>
                  <li>
                    <Link to="/compte?onglet=commandes">Mes commandes</Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login">Se connecter</Link>
                  </li>
                  <li>
                    <Link to="/signup">Créer un compte</Link>
                  </li>
                </>
              )}
              <li>
                <Link to="/panier">Mon panier</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Aide & maison</h3>
            <ul>
              <li>
                <Link to="/livraison">Livraison & paiement</Link>
              </li>
              <li>
                <Link to="/livraison#retours">Échanges et retours</Link>
              </li>
              <li>
                <Link to="/marques">Les marques</Link>
              </li>
              <li>
                <Link to="/articles?enStock=1">Disponible tout de suite</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} KANZ — Prix en dinars tunisiens, TVA incluse.</span>
          <div className="legal">
            <Link to="/livraison">Livraison</Link>
            <Link to="/livraison#retours">Retours</Link>
            <Link to="/articleIA">Laboratoire IA</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
