import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import QtyStepper from '../components/ui/QtyStepper';
import { Icon } from '../components/ui/Icon';
import { formatPrix, imageUrl, LIVRAISON } from '../lib/format';

export default function Cart() {
  const { user } = useAuth();
  const { cart, loading, updateQty, removeItem, clearCart, livraison, total, pending } =
    useCart();

  if (!user) {
    return (
      <div className="shell">
        <div className="page-head">
          <h1>Votre panier</h1>
        </div>
        <div className="empty-state" style={{ marginBottom: 72 }}>
          <span className="empty-icon">
            <Icon name="bag" size={24} />
          </span>
          <h2>Connectez-vous pour garder votre panier.</h2>
          <p>
            Le panier est rattaché à votre compte : il vous suit d&apos;un appareil à
            l&apos;autre et reste privé.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link to="/login" className="btn-solid">
              Se connecter <Icon name="arrow-right" size={17} />
            </Link>
            <Link to="/signup" className="btn-line">
              Créer un compte
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const reste = Math.max(0, LIVRAISON.seuilGratuit - cart.sousTotal);
  const progression = Math.min(
    100,
    Math.round((cart.sousTotal / LIVRAISON.seuilGratuit) * 100)
  );

  if (!loading && cart.items.length === 0) {
    return (
      <div className="shell">
        <div className="page-head">
          <h1>Votre panier</h1>
        </div>
        <div className="empty-state" style={{ marginBottom: 72 }}>
          <span className="empty-icon">
            <Icon name="bag" size={24} />
          </span>
          <h2>Votre panier est vide.</h2>
          <p>
            Parcourez les cinq rayons : il y a sûrement une ampoule, un livre ou un
            paquet de café qui attend.
          </p>
          <Link to="/articles" className="btn-solid">
            Parcourir la boutique <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <div className="page-head">
        <h1>Votre panier</h1>
        <p>
          <strong>{cart.totalArticles}</strong> article
          {cart.totalArticles > 1 ? 's' : ''} · prix en dinars tunisiens
        </p>
      </div>

      <div className="cart-layout">
        <div>
          <div className="cart-lines" aria-busy={loading}>
            {cart.items.map((line) => {
              const stock = Number(line.article.qtestock) || 0;
              return (
                <div className="cart-line" key={line.article._id}>
                  <Link
                    to={`/article/${line.article._id}`}
                    className="cart-line-media"
                    aria-label={`Voir ${line.article.designation}`}
                  >
                    <img
                      src={imageUrl(line.article.imageart, 300)}
                      alt={line.article.designation}
                      loading="lazy"
                    />
                  </Link>

                  <div className="cart-line-info">
                    {line.article.marque && (
                      <p className="cart-line-brand">{line.article.marque}</p>
                    )}
                    <Link
                      to={`/article/${line.article._id}`}
                      className="cart-line-name"
                    >
                      {line.article.designation}
                    </Link>
                    <p className="cart-line-price">
                      {formatPrix(line.article.prix)} l&apos;unité
                    </p>
                    <div className="cart-line-tools">
                      <QtyStepper
                        value={line.quantite}
                        min={1}
                        max={Math.max(1, Math.min(stock, 20))}
                        onChange={(v) => updateQty(line.article._id, v)}
                        label={`Quantité pour ${line.article.designation}`}
                      />
                      <button
                        type="button"
                        className="cart-line-remove"
                        onClick={() => removeItem(line.article._id, line.article.designation)}
                        disabled={pending === line.article._id}
                      >
                        Retirer
                      </button>
                    </div>
                    {stock > 0 && stock <= 5 && (
                      <p className="stock-note stock-note--low">
                        Plus que {stock} en stock
                      </p>
                    )}
                    {stock <= 0 && (
                      <p className="stock-note stock-note--out">
                        Épuisé : retirez-le pour continuer
                      </p>
                    )}
                  </div>

                  <p className="cart-line-total">
                    {formatPrix(line.ligneTotal)}
                    <span>
                      {line.quantite} × {formatPrix(line.article.prix)}
                    </span>
                  </p>
                </div>
              );
            })}
          </div>

          <Link to="/articles" className="continue">
            <Icon name="arrow-left" size={15} /> Continuer les achats
          </Link>
        </div>

        <aside className="summary" aria-label="Récapitulatif du panier">
          <h2>Récapitulatif</h2>
          <div className="summary-row">
            <span>Sous-total</span>
            <span>{formatPrix(cart.sousTotal)}</span>
          </div>
          <div className="summary-row">
            <span>Livraison</span>
            <span>{livraison === 0 ? 'Offerte' : formatPrix(livraison)}</span>
          </div>

          <div className="free-shipping">
            {reste > 0 ? (
              <>
                <p>
                  Plus que <strong>{formatPrix(reste)}</strong> pour la livraison
                  offerte.
                </p>
                <div
                  className="free-shipping-track"
                  role="progressbar"
                  aria-valuenow={progression}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progression vers la livraison offerte"
                >
                  <div className="free-shipping-fill" style={{ width: `${progression}%` }} />
                </div>
              </>
            ) : (
              <p>
                <strong>Livraison offerte</strong> : votre commande dépasse{' '}
                {formatPrix(LIVRAISON.seuilGratuit)}.
              </p>
            )}
          </div>

          <div className="summary-total">
            <span>Total à payer</span>
            <p className="price">
              {formatPrix(total).replace(' DT', '')}
              <span className="unit">DT</span>
            </p>
          </div>

          <Link to="/commande" className="btn-solid btn-block">
            Passer la commande <Icon name="arrow-right" size={17} className="arrow" />
          </Link>

          <p className="summary-note">
            Paiement à la livraison. Stock vérifié au moment de la commande.
          </p>

          <button type="button" className="summary-remove" onClick={clearCart}>
            Vider le panier
          </button>
        </aside>
      </div>
    </div>
  );
}
