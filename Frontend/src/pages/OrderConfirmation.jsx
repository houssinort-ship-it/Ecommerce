import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import api from '../api';
import { Icon } from '../components/ui/Icon';
import { formatDate, formatPrix, imageUrl, statutCommande } from '../lib/format';

export default function OrderConfirmation() {
  const { id } = useParams();
  const { state } = useLocation();
  const [commande, setCommande] = useState(state?.commande || null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    if (commande?._id === id) return;
    api
      .get(`/orders/${id}`)
      .then((res) => setCommande(res.data))
      .catch(() => setErreur('Cette commande est introuvable.'));
  }, [id, commande]);

  if (erreur) {
    return (
      <div className="shell">
        <div className="empty-state" style={{ marginBlock: 72 }}>
          <span className="empty-icon">
            <Icon name="alert" size={24} />
          </span>
          <h2>Commande introuvable.</h2>
          <p>{erreur}</p>
          <Link to="/compte?onglet=commandes" className="btn-solid">
            Voir mes commandes
          </Link>
        </div>
      </div>
    );
  }

  if (!commande) {
    return (
      <div className="shell confirmation">
        <div className="skeleton" style={{ height: 68, width: 68, borderRadius: '50%' }} />
        <div className="skeleton" style={{ height: 44, width: '60%', marginTop: 24 }} />
        <div className="skeleton" style={{ height: 16, width: '80%', marginTop: 18 }} />
        <div className="skeleton" style={{ height: 220, marginTop: 32 }} />
      </div>
    );
  }

  return (
    <div className="shell confirmation">
      <div className="confirmation-mark">
        <Icon name="check" size={30} />
      </div>
      <h1>Commande enregistrée.</h1>
      <p className="lede">
        Merci {commande.adresse?.nom?.split(' ')[0]}. Nous préparons votre colis ; le
        livreur vous appellera au {commande.adresse?.telephone} pour convenir de la
        remise.
      </p>

      <div className="order-card">
        <div className="order-card-head">
          <strong>{commande.numero}</strong>
          <span>
            {formatDate(commande.createdAt)} ·{' '}
            <span className="pill pill--wait">{statutCommande(commande.statut)}</span>
          </span>
        </div>

        <div className="order-lines">
          {commande.items.map((line, index) => (
            <div className="order-line" key={`${line.reference}-${index}`}>
              <img src={imageUrl(line.imageart, 120)} alt="" loading="lazy" />
              <div>
                <p>{line.designation}</p>
                <small>
                  {line.marque} · {line.quantite} × {formatPrix(line.prix)}
                </small>
              </div>
              <b>{formatPrix(line.quantite * line.prix)}</b>
            </div>
          ))}
        </div>

        <div className="order-totals">
          <div className="summary-row">
            <span>Sous-total</span>
            <span>{formatPrix(commande.sousTotal)}</span>
          </div>
          <div className="summary-row">
            <span>Livraison</span>
            <span>
              {commande.livraison === 0 ? 'Offerte' : formatPrix(commande.livraison)}
            </span>
          </div>
          <div className="summary-row">
            <span>Paiement</span>
            <span>À la livraison</span>
          </div>
          <div className="summary-total">
            <span>À payer au livreur</span>
            <p className="price">
              {formatPrix(commande.total).replace(' DT', '')}
              <span className="unit">DT</span>
            </p>
          </div>
        </div>

        <p className="order-address">
          Livraison à {commande.adresse?.nom}
          <br />
          {commande.adresse?.adresse}
          <br />
          {commande.adresse?.codePostal} {commande.adresse?.ville},{' '}
          {commande.adresse?.pays || 'Tunisie'}
          {commande.adresse?.notes && (
            <>
              <br />
              Note : {commande.adresse.notes}
            </>
          )}
        </p>
      </div>

      <div className="confirmation-actions">
        <Link to="/articles" className="btn-solid">
          Continuer les achats <Icon name="arrow-right" size={17} className="arrow" />
        </Link>
        <Link to="/compte?onglet=commandes" className="btn-line">
          Voir mes commandes
        </Link>
      </div>
    </div>
  );
}
