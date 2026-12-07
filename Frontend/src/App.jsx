import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import Catalogue from './pages/Catalogue';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import Profile from './pages/Profile';
import Livraison from './pages/Livraison';
import AdminUsers from './pages/AdminUsers';
import Login from './components/Login';
import Signup from './components/Signup';
import AddArticle from './components/AddArticle';
import EditArticle from './components/EditArticle';
const ListeMarques = lazy(() => import('./components/ListeMarques'));

// Le laboratoire IA (SDK Gemini + MCP) est chargé à la demande : il ne pèse
// pas sur le premier chargement de la boutique.
const ListarticlesIA = lazy(() => import('./components/ListarticlesIA'));
const CategoriesMCP = lazy(() => import('./components/ia-mcp/CategoriesMCP'));
const ScategoriesMCP = lazy(() => import('./components/ia-mcp/ScategoriesMCP'));
const ArticlesMCP = lazy(() => import('./components/ia-mcp/ArticlesMCP'));
import { useAuth } from './context/AuthContext';
import { Icon } from './components/ui/Icon';

// Pages réservées aux utilisateurs connectés (le backend vérifie aussi le token)
function RequireAuth({ children }) {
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
  return children;
}

function RequireAdmin({ children }) {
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
  if (user.role !== 'admin') {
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

function NotFound() {
  return (
    <div className="shell">
      <div className="empty-state" style={{ marginBlock: 72 }}>
        <span className="empty-icon">
          <Icon name="box" size={24} />
        </span>
        <h2>Cette page n&apos;existe pas.</h2>
        <p>
          Le lien est peut-être ancien. La boutique, elle, est toujours là.
        </p>
        <a href="/articles" className="btn-solid">
          Retour à la boutique <Icon name="arrow-right" size={17} />
        </a>
      </div>
    </div>
  );
}

function App() {
  return (
    <Layout>
      <Suspense
        fallback={
          <div className="shell" style={{ paddingBlock: 64 }}>
            <div className="skeleton" style={{ height: 240, borderRadius: 14 }} />
          </div>
        }
      >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/articles" element={<Catalogue />} />
        <Route path="/article/:id" element={<ProductDetail />} />
        <Route path="/panier" element={<Cart />} />
        <Route
          path="/commande"
          element={
            <RequireAuth>
              <Checkout />
            </RequireAuth>
          }
        />
        <Route
          path="/commande/:id/confirmation"
          element={
            <RequireAuth>
              <OrderConfirmation />
            </RequireAuth>
          }
        />
        <Route
          path="/compte"
          element={
            <RequireAuth>
              <Profile />
            </RequireAuth>
          }
        />
        <Route path="/livraison" element={<Livraison />} />
        <Route
          path="/admin/utilisateurs"
          element={
            <RequireAdmin>
              <AdminUsers />
            </RequireAdmin>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Administration du catalogue (existant) */}
        <Route
          path="/addArticle"
          element={
            <RequireAdmin>
              <div className="shell">
                <AddArticle />
              </div>
            </RequireAdmin>
          }
        />
        <Route
          path="/editArticle/:id"
          element={
            <RequireAdmin>
              <div className="shell">
                <EditArticle />
              </div>
            </RequireAdmin>
          }
        />

        {/* Laboratoire : pages existantes (Bootstrap) */}
        <Route
          path="/marques"
          element={
            <div className="shell" style={{ paddingBlock: 32 }}>
              <ListeMarques />
            </div>
          }
        />
        <Route
          path="/articleIA"
          element={
            <div className="shell" style={{ paddingBlock: 32 }}>
              <ListarticlesIA />
            </div>
          }
        />
        <Route
          path="/ia-mcp/categories"
          element={
            <div className="shell" style={{ paddingBlock: 32 }}>
              <CategoriesMCP />
            </div>
          }
        />
        <Route
          path="/ia-mcp/scategories"
          element={
            <div className="shell" style={{ paddingBlock: 32 }}>
              <ScategoriesMCP />
            </div>
          }
        />
        <Route
          path="/ia-mcp/articles"
          element={
            <div className="shell" style={{ paddingBlock: 32 }}>
              <ArticlesMCP />
            </div>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </Layout>
  );
}

export default App;
