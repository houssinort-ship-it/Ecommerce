import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api, { apiError } from '../api';
import { Icon } from './ui/Icon';
import { imageUrl } from '../lib/format';

const VIDE = {
  reference: '',
  designation: '',
  marque: '',
  prix: '',
  qtestock: '',
  imageart: '',
  scategorieID: '',
};

function AddArticle() {
  const navigate = useNavigate();
  const [form, setForm] = useState(VIDE);
  const [scategories, setScategories] = useState([]);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    api
      .get('/scategories')
      .then((res) => setScategories(res.data))
      .catch(() => setErreur('Les sous-catégories n\u2019ont pas pu être chargées.'));
  }, []);

  const changer = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const soumettre = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await api.post('/articles', {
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
      setErreur(apiError(error, 'Insertion impossible. Vérifiez la référence.'));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="admin">
      <div className="admin-head">
        <div>
          <h1>Ajouter un article</h1>
          <p>La référence doit être unique. Le prix et le stock sont en nombres.</p>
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
              <input
                id="reference"
                name="reference"
                value={form.reference}
                onChange={changer}
                required
              />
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
              placeholder="https://…"
              value={form.imageart}
              onChange={changer}
              required
            />
          </div>

          {form.imageart && (
            <div className="admin-preview">
              <img src={imageUrl(form.imageart, 200)} alt="Aperçu de l'article" />
              <p>Aperçu de l&apos;image telle qu&apos;elle apparaîtra dans la fiche.</p>
            </div>
          )}

          <div className="admin-actions">
            <button type="submit" className="btn-solid" disabled={envoi}>
              {envoi ? 'Enregistrement…' : 'Ajouter au catalogue'}
            </button>
            <Link to="/articles" className="btn-line">
              Annuler
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddArticle;
