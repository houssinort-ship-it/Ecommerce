import { Link } from 'react-router';
import { Icon } from '../components/ui/Icon';
import { formatPrix, LIVRAISON } from '../lib/format';

export default function Livraison() {
  return (
    <div className="shell">
      <div className="page-head">
        <h1>Livraison, paiement et retours</h1>
        <p>Les règles de la maison, sans astérisque.</p>
      </div>

      <div className="info-layout">
        <div className="info-body">
          <section id="livraison" className="info-section">
            <h2>Livraison partout en Tunisie</h2>
            <p>
              Chaque commande est préparée depuis notre magasin de Sfax, puis remise
              au transporteur. Les frais de livraison sont de{' '}
              {formatPrix(LIVRAISON.frais)} et deviennent gratuits dès{' '}
              {formatPrix(LIVRAISON.seuilGratuit)} d&apos;achat.
            </p>
            <ul className="info-list">
              <li>
                <Icon name="truck" size={18} />
                <span>
                  <strong>{formatPrix(LIVRAISON.frais)} de livraison</strong> sur toute
                  commande inférieure à {formatPrix(LIVRAISON.seuilGratuit)}.
                </span>
              </li>
              <li>
                <Icon name="box" size={18} />
                <span>
                  <strong>Offerte dès {formatPrix(LIVRAISON.seuilGratuit)}</strong> de
                  panier, avant application des frais.
                </span>
              </li>
              <li>
                <Icon name="pin" size={18} />
                <span>
                  <strong>Sfax et sa région</strong> : remise en main propre possible,
                  sur rendez-vous par email.
                </span>
              </li>
            </ul>
          </section>

          <section id="paiement" className="info-section">
            <h2>Paiement à la livraison</h2>
            <p>
              Aucune carte n&apos;est demandée en ligne. Vous réglez en espèces au
              livreur, au moment où le colis vous est remis. Le montant exact à payer
              est affiché sur la page de confirmation et rappelé sur le bon de
              livraison.
            </p>
            <div className="notice notice--neutral">
              <Icon name="cash" size={18} />
              <span>
                Préparez l&apos;appoint : nos livreurs ne disposent pas toujours de
                monnaie.
              </span>
            </div>
          </section>

          <section id="retours" className="info-section">
            <h2>Échanges et retours</h2>
            <p>
              Les retours ne sont pas encore gérés en ligne. Si un article arrive
              endommagé ou ne correspond pas à la commande, écrivez-nous à{' '}
              <a href="mailto:bonjour@kanz.example">bonjour@kanz.example</a> avec le
              numéro de commande : nous traitons chaque cas directement avec le
              transporteur.
            </p>
          </section>

          <section id="stock" className="info-section">
            <h2>Stock et disponibilité</h2>
            <p>
              Le stock affiché est celui du magasin. À la validation de la commande,
              la quantité est retirée immédiatement de la base : deux clients ne
              peuvent pas acheter le même dernier exemplaire. Si un article devient
              indisponible entre le panier et le paiement, la commande est refusée
              avec un message clair.
            </p>
          </section>

          <section id="compte" className="info-section">
            <h2>Compte et panier</h2>
            <p>
              Le panier est rattaché à votre compte : il vous suit d&apos;un appareil à
              l&apos;autre et reste invisible pour les autres clients. Votre mot de
              passe est chiffré avec bcrypt et la session expire au bout de sept
              jours.
            </p>
          </section>

          <section id="contact" className="info-section">
            <h2>Nous écrire</h2>
            <p>
              Une question sur une commande, un produit ou une livraison ? Écrivez à{' '}
              <a href="mailto:bonjour@kanz.example">bonjour@kanz.example</a>. Nous
              répondons du lundi au samedi.
            </p>
          </section>
        </div>

        <aside className="info-aside">
          <h2>En un coup d&apos;œil</h2>
          <dl>
            <dt>Frais de livraison</dt>
            <dd>{formatPrix(LIVRAISON.frais)}</dd>
            <dt>Livraison offerte</dt>
            <dd>dès {formatPrix(LIVRAISON.seuilGratuit)}</dd>
            <dt>Paiement</dt>
            <dd>À la livraison</dd>
            <dt>Départ</dt>
            <dd>Sfax, Tunisie</dd>
            <dt>Contact</dt>
            <dd>bonjour@kanz.example</dd>
          </dl>
          <Link to="/articles" className="btn-solid btn-block">
            Parcourir la boutique <Icon name="arrow-right" size={17} className="arrow" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
