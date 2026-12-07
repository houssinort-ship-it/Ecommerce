import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import api, { apiError } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Icon } from '../components/ui/Icon';
import { formatPrix, imageUrl, LIVRAISON } from '../lib/format';

const VIDE = {
  nom: '',
  email: '',
  telephone: '',
  adresse: '',
  ville: '',
  codePostal: '',
  notes: '',
};

function valider(form) {
  const erreurs = {};
  if (form.nom.trim().length < 2) erreurs.nom = 'Indiquez le nom du destinataire.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()))
    erreurs.email = 'Adresse email invalide.';
  if (form.telephone.replace(/\D/g, '').length < 6)
    erreurs.telephone = 'Numéro de téléphone invalide.';
  if (form.adresse.trim().length < 5)
    erreurs.adresse = 'Indiquez la rue et le numéro.';
  if (form.ville.trim().length < 2) erreurs.ville = 'Indiquez la ville.';
  if (form.codePostal.trim().length < 3) erreurs.codePostal = 'Code postal invalide.';
  return erreurs;
}

export default function Checkout() {
  const { user } = useAuth();
  const { cart, pret, livraison, total, refresh } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    ...VIDE,
    nom: user?.nom || '',
    email: user?.email || '',
  });
  const [erreurs, setErreurs] = useState({});
  const [envoi, setEnvoi] = useState(false);
  const [erreurGlobale, setErreurGlobale] = useState('');

  const changer = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErreurs((prev) => ({ ...prev, [name]: undefined }));
  };

  // On attend le premier chargement du panier : sinon une commande directe
  // renverrait un client qui a déjà des articles vers un panier vide.
  if (!pret) {
    return (
      <div className="shell" style={{ paddingBlock: 64 }}>
        <div className="skeleton" style={{ height: 320, borderRadius: 14 }} />
      </div>
    );
  }

  if (cart.items.length === 0 && !envoi) {
    return <Navigate to="/panier" replace />;
  }

  const envoyer = async (e) => {
    e.preventDefault();
    const trouvees = valider(form);
    setErreurs(trouvees);
    if (Object.keys(trouvees).length > 0) {
      document.querySelector('.field-error')?.scrollIntoView({ block: 'center' });
      return;
    }

    setEnvoi(true);
    setErreurGlobale('');
    try {
      const res = await api.post('/orders', {
        adresse: { ...form, pays: 'Tunisie' },
      });
      await refresh();
      navigate(`/commande/${res.data._id}/confirmation`, {
        replace: true,
        state: { commande: res.data },
      });
    } catch (error) {
      setErreurGlobale(apiError(error, 'La commande n\u2019a pas pu être enregistrée.'));
      setEnvoi(false);
    }
  };

  return (
    <div className="shell">
      <div className="page-head">
        <h1>Finaliser la commande</h1>
        <p>Paiement à la livraison, aucune carte demandée.</p>
      </div>

      <nav className="steps" aria-label="Étapes de la commande">
        <Link to="/panier" className="is-done">
          <span className="num" aria-hidden="true">
            <Icon name="check" size={12} />
          </span>
          Panier
        </Link>
        <span className="sep" aria-hidden="true">
          —
        </span>
        <span className="is-current" aria-current="step">
          <span className="num" aria-hidden="true">
            2
          </span>
          Livraison
        </span>
        <span className="sep" aria-hidden="true">
          —
        </span>
        <span>
          <span className="num" aria-hidden="true">
            3
          </span>
          Confirmation
        </span>
      </nav>

      <div className="checkout-layout">
        <form onSubmit={envoyer} noValidate>
          <section className="form-section">
            <h2>Destinataire</h2>
            <p>Ces informations servent uniquement à livrer le colis.</p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="nom">Nom complet</label>
                <input
                  id="nom"
                  name="nom"
                  autoComplete="name"
                  value={form.nom}
                  onChange={changer}
                  aria-invalid={Boolean(erreurs.nom)}
                  required
                />
                {erreurs.nom && <p className="field-error">{erreurs.nom}</p>}
              </div>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={changer}
                  aria-invalid={Boolean(erreurs.email)}
                  required
                />
                {erreurs.email && <p className="field-error">{erreurs.email}</p>}
              </div>
              <div className="field">
                <label htmlFor="telephone">Téléphone</label>
                <input
                  id="telephone"
                  name="telephone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="22 000 000"
                  value={form.telephone}
                  onChange={changer}
                  aria-invalid={Boolean(erreurs.telephone)}
                  required
                />
                {erreurs.telephone && (
                  <p className="field-error">{erreurs.telephone}</p>
                )}
              </div>
              <div className="field">
                <label htmlFor="ville">Ville</label>
                <input
                  id="ville"
                  name="ville"
                  autoComplete="address-level2"
                  placeholder="Sfax"
                  value={form.ville}
                  onChange={changer}
                  aria-invalid={Boolean(erreurs.ville)}
                  required
                />
                {erreurs.ville && <p className="field-error">{erreurs.ville}</p>}
              </div>
              <div className="field span-2">
                <label htmlFor="adresse">Adresse de livraison</label>
                <input
                  id="adresse"
                  name="adresse"
                  autoComplete="street-address"
                  placeholder="Rue, immeuble, appartement"
                  value={form.adresse}
                  onChange={changer}
                  aria-invalid={Boolean(erreurs.adresse)}
                  required
                />
                {erreurs.adresse && <p className="field-error">{erreurs.adresse}</p>}
              </div>
              <div className="field">
                <label htmlFor="codePostal">Code postal</label>
                <input
                  id="codePostal"
                  name="codePostal"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  placeholder="3000"
                  value={form.codePostal}
                  onChange={changer}
                  aria-invalid={Boolean(erreurs.codePostal)}
                  required
                />
                {erreurs.codePostal && (
                  <p className="field-error">{erreurs.codePostal}</p>
                )}
              </div>
              <div className="field">
                <label htmlFor="pays">Pays</label>
                <input id="pays" name="pays" value="Tunisie" readOnly />
              </div>
              <div className="field span-2">
                <label htmlFor="notes">Instructions pour le livreur (facultatif)</label>
                <textarea
                  id="notes"
                  name="notes"
                  maxLength={500}
                  placeholder="Étage, code d'entrée, horaire de livraison…"
                  value={form.notes}
                  onChange={changer}
                />
              </div>
            </div>
          </section>

          <section className="form-section">
            <h2>Paiement</h2>
            <div className="notice notice--neutral" style={{ alignItems: 'center' }}>
              <Icon name="cash" size={20} />
              <span>
                Paiement à la livraison. Le livreur encaisse le montant exact en
                espèces à la remise du colis.
              </span>
            </div>
          </section>

          {erreurGlobale && <div className="notice">{erreurGlobale}</div>}

          <div className="checkout-submit">
            <button type="submit" className="btn-solid" disabled={envoi}>
              {envoi ? (
                'Enregistrement…'
              ) : (
                <>
                  Confirmer la commande <Icon name="arrow-right" size={17} className="arrow" />
                </>
              )}
            </button>
            <p>
              Vous serez débité de {formatPrix(total)} à la réception.
            </p>
          </div>
        </form>

        <aside className="summary" aria-label="Récapitulatif de la commande">
          <h2>Votre commande</h2>
          <div className="order-mini">
            {cart.items.map((line) => (
              <div className="order-mini-line" key={line.article._id}>
                <img
                  src={imageUrl(line.article.imageart, 160)}
                  alt={line.article.designation}
                  loading="lazy"
                />
                <div>
                  <p>{line.article.designation}</p>
                  <span>
                    {line.quantite} × {formatPrix(line.article.prix)}
                  </span>
                </div>
                <b>{formatPrix(line.ligneTotal)}</b>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Sous-total</span>
            <span>{formatPrix(cart.sousTotal)}</span>
          </div>
          <div className="summary-row">
            <span>Livraison</span>
            <span>{livraison === 0 ? 'Offerte' : formatPrix(livraison)}</span>
          </div>

          <div className="summary-total">
            <span>Total</span>
            <p className="price">
              {formatPrix(total).replace(' DT', '')}
              <span className="unit">DT</span>
            </p>
          </div>

          <p className="summary-note">
            {livraison === 0
              ? `Livraison offerte : votre panier dépasse ${formatPrix(LIVRAISON.seuilGratuit)}.`
              : `Ajoutez ${formatPrix(LIVRAISON.seuilGratuit - cart.sousTotal)} pour la livraison offerte.`}
          </p>

          <Link to="/panier" className="continue">
            <Icon name="arrow-left" size={15} /> Modifier le panier
          </Link>
        </aside>
      </div>
    </div>
  );
}
