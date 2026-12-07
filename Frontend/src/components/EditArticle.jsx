import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { apiError } from '../api';
import { Icon } from './ui/Icon';
import { imageUrl } from '../lib/format';

function EditArticle() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form, setForm] = useState(null);
  const [scategories, setScategories] = useState([]);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api
      .get('/scategories')
      .then((res) => setScategories(res.data))
      .catch(() => setErreur('Les sous-catégories n\u2019ont pas pu être chargées.'));

    api
      .get(`/articles/${id}`)
      .then((res) =>
        setForm({
          reference: res.data.reference ?? '',
          designation: res.data.designation ?? '',
          marque: res.data.marque ?? '',
          prix: res.data.prix ?? '',
          qtestock: res.data.qtestock ?? '',
          imageart: res.data.imageart ?? '',
          scategorieID: res.data.scategorieID?._id ?? res.data.scategorieID ?? '',
        })
      )
      .catch(() => setErreur('Cet article est introuvable.'));
  }, [id]);

  const changer = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await api.put(`/articles/${id}`, {
        reference: form.reference.trim(),
        designation: form.designation.trim(),
        marque: form.marque.trim(),
        prix: Number(form.prix),
        qtestock: Number(form.qtestock),
        imageart: form.imageart.trim(),
        scategorieID: form.scategorieID,
      });
      navigate('/articles');
    } catch (error) {
      setErreur(apiError(error, 'Modification impossible.'));
    } finally {
      setEnvoi(false);
    }
  };

  if (!form) {
    return (
      <div className="admin">
        <div className="skeleton" style={{ height: 320, borderRadius: 14 }} />
      </div>
    );
  }

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>Modifier l&apos;article</h1>
          <p>Les changements sont visibles immédiatement dans la boutique.</p>
        </div>
        <Link to="/articles" className="btn-line">
          <Icon name="arrow-left" size={16} /> Retour au catalogue
        </Link>
      </div>

      <div className="admin-card">
        {erreur && (
          <div className="notice" style={{ marginBottom: 18 }} role="alert">
            <Icon name="alert" size={17} />
            <span>{erreur}</span>
          </div>
        )}

        <form className="admin-form" onSubmit={soumettre}>
          <div className="row-2">
            <div className="field">
              <label htmlFor="reference">Référence</label>
              <input id="reference" name="reference" value={form.reference} onChange={changer} required />
            </div>
            <div className="field">
              <label htmlFor="designation">Désignation</label>
              <input
                id="designation"
                name="designation"
                value={form.designation}
                onChange={changer}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="marque">Marque</label>
              <input id="marque" name="marque" value={form.marque} onChange={changer} required />
            </div>
            <div className="field">
              <label htmlFor="scategorieID">Sous-catégorie</label>
              <select
                id="scategorieID"
                name="scategorieID"
                value={form.scategorieID}
                onChange={changer}
                required
              >
                <option value="">Choisir…</option>
                {scategories.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.nomscategorie}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="prix">Prix (DT)</label>
              <input
                id="prix"
                name="prix"
                type="number"
                step="0.01"
                min="0"
                value={form.prix}
                onChange={changer}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="qtestock">Quantité en stock</label>
              <input
                id="qtestock"
                name="qtestock"
                type="number"
                min="0"
                value={form.qtestock}
                onChange={changer}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="imageart">Image (URL)</label>
            <input
              id="imageart"
              name="imageart"
              type="url"
              value={form.imageart}
              onChange={changer}
              required
            />
          </div>

          {form.imageart && (
            <div className="admin-preview">
              <img src={imageUrl(form.imageart, 200)} alt="Aperçu de l'article" />
              <p>Photo actuelle de la fiche produit.</p>
            </div>
          )}

          <div className="admin-actions">
            <button type="submit" className="btn-solid" disabled={envoi}>
              {envoi ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
            <Link to="/articles" className="btn-line">
              Annuler
            </Link>
            <Link to={`/article/${id}`} className="btn-quiet">
              Voir la fiche
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditArticle;
