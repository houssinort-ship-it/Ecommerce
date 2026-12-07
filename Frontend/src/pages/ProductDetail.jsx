import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ui/ProductCard';
import QtyStepper from '../components/ui/QtyStepper';
import { Icon } from '../components/ui/Icon';
import { formatPrix, imageUrl, LIVRAISON } from '../lib/format';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem, pending } = useCart();

  const [article, setArticle] = useState(null);
  const [similaires, setSimilaires] = useState([]);
  const [quantite, setQuantite] = useState(1);
  const [etat, setEtat] = useState('chargement'); // chargement | pret | introuvable | erreur

  useEffect(() => {
    let vivant = true;
    setEtat('chargement');
    setQuantite(1);
    api
      .get(`/articles/${id}`)
      .then((res) => {
        if (!vivant) return;
        setArticle(res.data);
        setEtat('pret');
        const scat = res.data.scategorieID?._id;
        if (!scat) return null;
        return api.get('/articles', {
          params: { scategorie: scat, limit: 9, enStock: '1' },
        });
      })
      .then((res) => {
        if (vivant && res) {
          setSimilaires(res.data.filter((a) => a._id !== id).slice(0, 4));
        }
      })
      .catch((err) => {
        if (!vivant) return;
        setEtat(err.response?.status === 404 ? 'introuvable' : 'erreur');
      });
    return () => {
      vivant = false;
    };
  }, [id]);

  const stock = Number(article?.qtestock) || 0;
  const max = Math.max(1, Math.min(stock, 20));
  const rayon = article?.scategorieID?.nomscategorie;

  const ajouter = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/article/${id}` } });
      return;
    }
    await addItem(article._id, quantite, article.designation);
  };

  if (etat === 'chargement') {
    return (
      <div className="shell">
        <div className="pdp">
          <div className="skeleton" style={{ aspectRatio: '1', borderRadius: 14 }} />
          <div className="skeleton-card" style={{ paddingTop: 20 }}>
            <div className="skeleton line" style={{ width: '40%' }} />
            <div className="skeleton line" />
            <div className="skeleton line" />
            <div className="skeleton line short" />
          </div>
        </div>
      </div>
    );
  }

  if (etat !== 'pret' || !article) {
    return (
      <div className="shell">
        <div className="empty-state" style={{ marginBlock: 64 }}>
          <span className="empty-icon">
            <Icon name="box" size={24} />
          </span>
          <h2>{etat === 'introuvable' ? 'Cet article n\u2019existe plus.' : 'Article indisponible.'}</h2>
          <p>
            Il a peut-être été retiré du catalogue. Le reste de la boutique vous
            attend.
          </p>
          <Link to="/articles" className="btn-solid">
            Retour à la boutique <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <nav className="breadcrumb" aria-label="Fil d'Ariane">
        <Link to="/articles">Boutique</Link>
        <span className="sep" aria-hidden="true">
          /
        </span>
        {rayon && (
          <>
            <Link to={`/articles?scategorie=${article.scategorieID?._id}`}>{rayon}</Link>
            <span className="sep" aria-hidden="true">
              /
            </span>
          </>
        )}
        <span aria-current="page">{article.designation}</span>
      </nav>

      <div className="pdp">
        <div className="pdp-media">
          <div className="pdp-media-frame">
            <img
              src={imageUrl(article.imageart, 1100)}
              alt={article.designation}
            />
          </div>
        </div>

        <div className="pdp-info">
          {article.marque && <p className="pdp-brand">{article.marque}</p>}
          <h1>{article.designation}</h1>
          <p className="pdp-ref">Référence {article.reference}</p>

          <div className="pdp-price-row">
            <p className="price price--lg">
              {formatPrix(article.prix).replace(' DT', '')}
              <span className="unit">DT</span>
            </p>
            <span
              className={`pdp-stock${
                stock <= 0 ? ' pdp-stock--out' : stock <= 5 ? ' pdp-stock--low' : ''
              }`}
            >
              {stock <= 0
                ? 'Épuisé'
                : stock <= 5
                  ? `Derniers exemplaires — ${stock} en stock`
                  : `En stock — ${stock} disponibles`}
            </span>
          </div>

          <p className="pdp-desc">
            {article.designation} de {article.marque}, dans notre rayon{' '}
            {rayon || 'maison'}. Vendu au prix du magasin, paiement à la livraison,
            stock réservé au moment de la commande.
          </p>

          <div className="pdp-buy">
            <QtyStepper
              value={quantite}
              max={max}
              onChange={setQuantite}
              label="Quantité à commander"
            />
            <button
              type="button"
              className="btn-solid"
              onClick={ajouter}
              disabled={stock <= 0 || pending === article._id}
            >
              <Icon name="bag" size={18} />
              {stock <= 0
                ? 'Article épuisé'
                : pending === article._id
                  ? 'Ajout…'
                  : 'Ajouter au panier'}
            </button>
          </div>

          <ul className="pdp-services">
            <li>
              <Icon name="truck" size={17} />
              <span>
                <strong>Livraison {LIVRAISON.frais} DT</strong>, offerte dès{' '}
                {LIVRAISON.seuilGratuit} DT d&apos;achat, partout en Tunisie.
              </span>
            </li>
            <li>
              <Icon name="cash" size={17} />
              <span>
                <strong>Paiement à la livraison.</strong> Vous réglez au livreur, une
                fois le colis en main.
              </span>
            </li>
            <li>
              <Icon name="box" size={17} />
              <span>
                <strong>Stock en direct.</strong> La quantité commandée est retirée du
                stock immédiatement.
              </span>
            </li>
          </ul>

          <div className="specs">
            <h2>Détails</h2>
            <dl>
              <dt>Marque</dt>
              <dd>{article.marque || '—'}</dd>
              <dt>Référence</dt>
              <dd>{article.reference}</dd>
              <dt>Rayon</dt>
              <dd>
                {rayon || '—'}
                {article.scategorieID?.categorieID ? null : null}
              </dd>
              <dt>Sous-catégorie</dt>
              <dd>{article.scategorieID?.nomscategorie || '—'}</dd>
              <dt>Disponibilité</dt>
              <dd>{stock > 0 ? `${stock} en stock` : 'Épuisé'}</dd>
            </dl>
          </div>
        </div>
      </div>

      {similaires.length > 0 && (
        <section className="related" aria-labelledby="similaires-titre">
          <div className="section-head">
            <h2 id="similaires-titre">Dans le même rayon.</h2>
            <Link
              to={`/articles?scategorie=${article.scategorieID?._id}`}
              className="link-arrow"
            >
              Voir tout le rayon <Icon name="arrow-right" size={15} />
            </Link>
          </div>
          <div className="pgrid">
            {similaires.map((a) => (
              <ProductCard key={a._id} article={a} rayon={rayon} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
