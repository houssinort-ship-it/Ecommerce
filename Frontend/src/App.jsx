import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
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
import ArticlesProteges from './pages/ArticlesProteges';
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
import ProtectedRoute from './components/auth/ProtectedRoute';
import { Icon } from './components/ui/Icon';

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
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/commande/:id/confirmation"
          element={
            <ProtectedRoute>
              <OrderConfirmation />
            </ProtectedRoute>
          }
        />
        <Route
          path="/compte"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route path="/livraison" element={<Livraison />} />
        {/* Liste d'articles lue sur une route protégée, avec le jeton. */}
        <Route
          path="/catalogue-protege"
          element={
            <ProtectedRoute>
              <ArticlesProteges />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/utilisateurs"
          element={
            <ProtectedRoute adminOnly>
              <AdminUsers />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Administration du catalogue (existant) */}
        <Route
          path="/addArticle"
          element={
            <ProtectedRoute adminOnly>
              <div className="shell">
                <AddArticle />
              </div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/editArticle/:id"
          element={
            <ProtectedRoute adminOnly>
              <div className="shell">
                <EditArticle />
              </div>
            </ProtectedRoute>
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
