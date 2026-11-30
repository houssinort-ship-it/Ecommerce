import { Navigate, Routes, Route } from 'react-router';
import ListArticles from './components/ListArticles';
import AddArticle from './components/AddArticle';
import EditArticle from './components/EditArticle';
import ListeMarques from './components/ListeMarques';
import Login from './components/Login';
import Signup from './components/Signup';
import ListarticlesIA from './components/ListarticlesIA';
import CategoriesMCP from './components/ia-mcp/CategoriesMCP';
import ScategoriesMCP from './components/ia-mcp/ScategoriesMCP';
import ArticlesMCP from './components/ia-mcp/ArticlesMCP';
import Menu from './Menu';
import { useAuth } from './context/AuthContext';

// Pages réservées aux utilisateurs connectés (le backend vérifie aussi le token)
function RequireAuth({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <>
      <Menu />
      <Routes>
        <Route path="/" element={<ListArticles />} />
        <Route path="/articles" element={<ListArticles />} />
        <Route path="/marques" element={<ListeMarques />} />
        <Route
          path="/addArticle"
          element={
            <RequireAuth>
              <AddArticle />
            </RequireAuth>
          }
        />
        <Route
          path="/editArticle/:id"
          element={
            <RequireAuth>
              <EditArticle />
            </RequireAuth>
          }
        />
        <Route path="/articleIA" element={<ListarticlesIA />} />
        <Route path="/ia-mcp/categories" element={<CategoriesMCP />} />
        <Route path="/ia-mcp/scategories" element={<ScategoriesMCP />} />
        <Route path="/ia-mcp/articles" element={<ArticlesMCP />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<h2 className="container my-3">Page introuvable</h2>} />
      </Routes>
    </>
  );
}

export default App;
