import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { apiError } from '../api';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/ui/Icon';
import { formatPrix, imageUrl } from '../lib/format';

// Liste d'articles servie par la route protégée GET /api/articles/protege.
// Le jeton est ajouté automatiquement par l'intercepteur axios.
export default function ArticlesProteges() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    let vivant = true;
    api
      .get('/articles/protege', { params: { limit: 50 } })
      .then((res) => {
        if (!vivant) return;
        setArticles(res.data.articles || []);
        setTotal(res.data.total || 0);
      })
      .catch((error) => vivant && setErreur(apiError(error, 'Chargement impossible')))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
  }, []);

  return (
    <div className="shell">
      <div className="page-head">
        <div>
          <h1>Catalogue protégé</h1>
          <p>
            Bonjour <strong>{user?.nom}</strong> — cette liste provient d&apos;une route
            qui exige un jeton valide.
          </p>
        </div>
        <Link to="/articles" className="btn-line">
          <Icon name="arrow-left" size={17} /> Boutique publique
        </Link>
      </div>

      {erreur && (
        <div className="notice" role="alert" style={{ marginBottom: 20 }}>
          <Icon name="alert" size={17} />
          <span>{erreur}</span>
        </div>
      )}

      {chargement ? (
        <div className="skeleton" style={{ height: 280, borderRadius: 14 }} />
      ) : articles.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="box" size={24} />
          </span>
          <h2>Aucun article à afficher.</h2>
          <p>Le catalogue est vide pour le moment.</p>
        </div>
      ) : (
        <>
          <p className="hint" style={{ marginBottom: 12 }}>
            {articles.length} article{articles.length > 1 ? 's' : ''} affiché
            {articles.length > 1 ? 's' : ''} sur {total}.
          </p>
          <div className="admin-table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Article</th>
                  <th>Prix</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((article) => (
                  <tr key={article._id}>
                    <td>{article.reference}</td>
                    <td>
                      <div className="admin-article">
                        <img src={imageUrl(article.imageart, 80)} alt="" loading="lazy" />
                        <span>{article.designation}</span>
                      </div>
                    </td>
                    <td>{formatPrix(article.prix)}</td>
                    <td>{article.qtestock ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
