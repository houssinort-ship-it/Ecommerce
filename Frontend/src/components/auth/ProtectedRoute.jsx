import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../ui/Icon';

// Route protégée : session obligatoire, et rôle administrateur si demandé.
// Le backend vérifie de toute façon le jeton et le rôle à chaque écriture.
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <div className="shell" style={{ paddingBlock: 96 }}>
        <div className="skeleton" style={{ height: 220, borderRadius: 14 }} />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    );
  }

  if (adminOnly && user.role !== 'admin') {
    return (
      <div className="shell">
        <div className="empty-state" style={{ marginBlock: 72 }}>
          <span className="empty-icon">
            <Icon name="lock" size={24} />
          </span>
          <h2>Accès réservé aux administrateurs.</h2>
          <p>
            La modification du catalogue est limitée aux comptes disposant du rôle
            administrateur. Votre compte ne l&apos;a pas.
          </p>
          <Link to="/articles" className="btn-solid">
            Retour à la boutique <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
