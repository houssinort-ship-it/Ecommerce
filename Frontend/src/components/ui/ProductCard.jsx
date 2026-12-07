import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatPrix, imageUrl } from '../../lib/format';
import { Icon } from './Icon';

export default function ProductCard({ article, rayon }) {
  const { addItem, pending } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!article) return null;

  const stock = Number(article.qtestock) || 0;
  const epuise = stock <= 0;
  const rare = stock > 0 && stock <= 5;

  const ajouter = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/article/${article._id}` } });
      return;
    }
    await addItem(article._id, 1, article.designation);
  };

  return (
    <article className="pcard">
      <div className="pcard-visual">
      <Link
        to={`/article/${article._id}`}
        className="pcard-media"
        aria-label={`Voir ${article.designation}`}
      >
        {epuise && <span className="pcard-badge pcard-badge--out">Épuisé</span>}
        {rare && <span className="pcard-badge pcard-badge--low">Derniers</span>}
        <img
          src={imageUrl(article.imageart, 560)}
          alt={article.designation}
          loading="lazy"
          width="560"
          height="560"
        />
      </Link>

      <button
        type="button"
        className="pcard-add"
        onClick={ajouter}
        disabled={epuise || pending === article._id}
        aria-label={
          epuise
            ? `${article.designation} est épuisé`
            : `Ajouter ${article.designation} au panier`
        }
      >
        <Icon name={epuise ? 'close' : 'plus'} size={18} />
      </button>
      </div>

      <div className="pcard-info">
        {article.marque && <p className="pcard-brand">{article.marque}</p>}
        <h3 className="pcard-title">
          <Link to={`/article/${article._id}`}>{article.designation}</Link>
        </h3>
        <div className="pcard-foot">
          <p className="price">
            <span className="visually-hidden">Prix : </span>
            {formatPrix(article.prix).replace(' DT', '')}
            <span className="unit">DT</span>
          </p>
        </div>
      </div>
    </article>
  );
}
