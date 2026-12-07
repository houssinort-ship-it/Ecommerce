import { Link } from 'react-router';
import { useFacets } from '../../hooks/useFacets';
import { imageUrl } from '../../lib/format';

// Mise en page commune à la connexion et à l'inscription : formulaire à
// droite, composition de rayons à gauche.
export default function AuthShell({ children }) {
  const { data: facets } = useFacets();
  const rayons = (facets?.rayons || []).slice(0, 3);

  return (
    <div className="auth">
      <div className="auth-visual" aria-hidden="true">
        <span className="brand">
          KANZ<span className="brand-mark">.</span>
        </span>

        <div className="auth-quote">
          <p>
            Un seul compte,
            <br />
            <em>cinq rayons.</em>
          </p>
          <span>Votre panier vous suit, d&apos;un appareil à l&apos;autre.</span>
        </div>

        <div className="auth-tiles">
          {rayons.map((r) =>
            r.image ? (
              <figure key={r._id}>
                <img src={imageUrl(r.image, 400)} alt="" loading="lazy" />
              </figure>
            ) : (
              <figure key={r._id} />
            )
          )}
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-form">{children}</div>
      </div>
    </div>
  );
}

export function AuthFoot({ texte, lien, vers }) {
  return (
    <p className="auth-foot">
      {texte} <Link to={vers}>{lien}</Link>
    </p>
  );
}
