import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import api from '../api';
import ProductCard from '../components/ui/ProductCard';
import { Icon } from '../components/ui/Icon';
import { useFacets } from '../hooks/useFacets';
import { formatPrix } from '../lib/format';

const SORTS = [
  ['recent', 'Nouveautés'],
  ['prix-asc', 'Prix croissant'],
  ['prix-desc', 'Prix décroissant'],
  ['nom', 'Nom, A à Z'],
  ['marque', 'Marque'],
];

const PAGE = 12;

export default function Catalogue() {
  const { data: facets, error: erreurFacets } = useFacets();
  const [params, setParams] = useSearchParams();

  const q = params.get('q') || '';
  const categorie = params.get('categorie') || '';
  const scategorie = params.get('scategorie') || '';
  const enStock = params.get('enStock') === '1';
  const prixMin = params.get('prixMin') || '';
  const prixMax = params.get('prixMax') || '';
  const sort = params.get('sort') || 'recent';
  const marquesSel = useMemo(
    () => (params.get('marque') || '').split(',').filter(Boolean),
    [params]
  );

  const [articles, setArticles] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [visibles, setVisibles] = useState(PAGE);
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [min, setMin] = useState(prixMin);
  const [max, setMax] = useState(prixMax);
  const [rayonsOuverts, setRayonsOuverts] = useState(true);
  const [marquesOuvertes, setMarquesOuvertes] = useState(true);
  const [prixOuvert, setPrixOuvert] = useState(true);
  const listeRef = useRef(null);

  const rayonActif = facets?.rayons.find((r) => String(r._id) === categorie);

  // Le tiroir de filtres mobile bloque le défilement de la page et se ferme
  // avec la touche Échap.
  useEffect(() => {
    if (!filtresOuverts) return undefined;
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setFiltresOuverts(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = avant;
      window.removeEventListener('keydown', onKey);
    };
  }, [filtresOuverts]);
  const sousCategorieActive = rayonActif?.scategories.find(
    (s) => String(s._id) === scategorie
  );

  useEffect(() => {
    setMin(prixMin);
    setMax(prixMax);
  }, [prixMin, prixMax]);

  // Nouvelle recherche : on revient à la première page de résultats
  useEffect(() => {
    setVisibles(PAGE);
  }, [q, categorie, scategorie, params.get('marque'), enStock, prixMin, prixMax, sort]);

  useEffect(() => {
    const controleur = new AbortController();
    setChargement(true);
    setErreur('');
    api
      .get('/articles', {
        signal: controleur.signal,
        params: {
          q: q || undefined,
          categorie: categorie || undefined,
          scategorie: scategorie || undefined,
          marque: marquesSel.length ? marquesSel.join(',') : undefined,
          prixMin: prixMin || undefined,
          prixMax: prixMax || undefined,
          enStock: enStock ? '1' : undefined,
          sort,
          limit: 500,
        },
      })
      .then((res) => setArticles(res.data))
      .catch((err) => {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setErreur('Le catalogue ne répond pas. Vérifiez que l\u2019API est lancée.');
        }
      })
      .finally(() => setChargement(false));
    return () => controleur.abort();
  }, [q, categorie, scategorie, marquesSel, prixMin, prixMax, enStock, sort]);

  const modifier = (patch) => {
    const suivant = new URLSearchParams(params);
    Object.entries(patch).forEach(([cle, valeur]) => {
      if (valeur === '' || valeur === null || valeur === undefined) suivant.delete(cle);
      else suivant.set(cle, valeur);
    });
    setParams(suivant, { replace: true });
  };

  const choisirRayon = (id) => {
    const suivant = new URLSearchParams(params);
    if (!id || id === categorie) suivant.delete('categorie');
    else suivant.set('categorie', id);
    suivant.delete('scategorie');
    setParams(suivant, { replace: true });
  };

  const choisirSousCategorie = (id) => {
    const suivant = new URLSearchParams(params);
    if (!id || id === scategorie) suivant.delete('scategorie');
    else suivant.set('scategorie', id);
    setParams(suivant, { replace: true });
  };

  const basculerMarque = (nom) => {
    const suivantes = marquesSel.includes(nom)
      ? marquesSel.filter((m) => m !== nom)
      : [...marquesSel, nom];
    modifier({ marque: suivantes.join(',') });
  };

  const appliquerPrix = (e) => {
    e.preventDefault();
    modifier({ prixMin: min.trim(), prixMax: max.trim() });
  };

  const reinitialiser = () => {
    const suivant = new URLSearchParams();
    if (q) suivant.set('q', q);
    setParams(suivant, { replace: true });
    setMin('');
    setMax('');
  };

  const filtresActifs =
    Boolean(categorie) ||
    Boolean(scategorie) ||
    marquesSel.length > 0 ||
    Boolean(prixMin) ||
    Boolean(prixMax) ||
    enStock;

  const affiches = articles.slice(0, visibles);
  const rayons = facets?.rayons || [];
  const marques = facets?.marques || [];
  const titre = rayonActif ? rayonActif.nom : 'La boutique';

  return (
    <div className="shell">
      <header className="catalog-head">
        <h1>{titre}</h1>
        <p>
          {rayonActif
            ? `${rayonActif.scategories.map((s) => s.nom).join(', ')} — ${rayonActif.count} références en stock, livrées partout en Tunisie.`
            : 'Électronique, informatique, sport, beauté et épicerie. Filtrez par rayon, marque ou prix.'}
        </p>
      </header>

      <div className="catalog-layout">
        {filtresOuverts && (
          <div
            className="filters-backdrop"
            onClick={() => setFiltresOuverts(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={`filters${filtresOuverts ? ' is-open' : ''}`}
          aria-label="Filtres"
        >
          <div className="filters-head">
            <h2>Filtres</h2>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {filtresActifs && (
                <button type="button" onClick={reinitialiser}>
                  Réinitialiser
                </button>
              )}
              <button
                type="button"
                className="icon-button filters-close"
                aria-label="Fermer les filtres"
                onClick={() => setFiltresOuverts(false)}
              >
                <Icon name="close" size={19} />
              </button>
            </div>
          </div>

          <div className="filter-group">
            <button
              type="button"
              className="filter-title"
              aria-expanded={rayonsOuverts}
              onClick={() => setRayonsOuverts((v) => !v)}
            >
              Rayons <Icon name="chevron" size={15} />
            </button>
            {rayonsOuverts && (
              <div className="filter-options">
                <label>
                  <input
                    type="radio"
                    name="rayon"
                    checked={!categorie}
                    onChange={() => choisirRayon('')}
                  />
                  Tous les rayons
                  <span className="count">{facets?.total ?? ''}</span>
                </label>
                {rayons.map((r) => (
                  <label key={r._id}>
                    <input
                      type="radio"
                      name="rayon"
                      checked={String(r._id) === categorie}
                      onChange={() => choisirRayon(String(r._id))}
                    />
                    {r.nom}
                    <span className="count">{r.count}</span>
                  </label>
                ))}
                {rayonActif && rayonActif.scategories.length > 0 && (
                  <div style={{ paddingLeft: 14, borderLeft: '1px solid var(--line)', marginTop: 6 }}>
                    <label>
                      <input
                        type="radio"
                        name="souscategorie"
                        checked={!scategorie}
                        onChange={() => choisirSousCategorie('')}
                      />
                      Toutes les sous-catégories
                    </label>
                    {rayonActif.scategories.map((s) => (
                      <label key={s._id}>
                        <input
                          type="radio"
                          name="souscategorie"
                          checked={String(s._id) === scategorie}
                          onChange={() => choisirSousCategorie(String(s._id))}
                        />
                        {s.nom}
                        <span className="count">{s.count}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="filter-group">
            <button
              type="button"
              className="filter-title"
              aria-expanded={marquesOuvertes}
              onClick={() => setMarquesOuvertes((v) => !v)}
            >
              Marques <Icon name="chevron" size={15} />
            </button>
            {marquesOuvertes && (
              <div className="filter-options filter-options--scroll">
                {marques.map((m) => (
                  <label key={m.nom}>
                    <input
                      type="checkbox"
                      checked={marquesSel.includes(m.nom)}
                      onChange={() => basculerMarque(m.nom)}
                    />
                    {m.nom}
                    <span className="count">{m.count}</span>
                  </label>
                ))}
                {marques.length === 0 && (
                  <p className="stock-note">Aucune marque disponible.</p>
                )}
              </div>
            )}
          </div>

          <div className="filter-group">
            <button
              type="button"
              className="filter-title"
              aria-expanded={prixOuvert}
              onClick={() => setPrixOuvert((v) => !v)}
            >
              Prix <Icon name="chevron" size={15} />
            </button>
            {prixOuvert && (
              <form className="price-range" onSubmit={appliquerPrix}>
                <div className="field">
                  <label htmlFor="prix-min" className="visually-hidden">
                    Prix minimum
                  </label>
                  <input
                    id="prix-min"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="Min"
                    value={min}
                    onChange={(e) => setMin(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="prix-max" className="visually-hidden">
                    Prix maximum
                  </label>
                  <input
                    id="prix-max"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="Max"
                    value={max}
                    onChange={(e) => setMax(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-line btn-sm filter-apply">
                  Appliquer
                </button>
              </form>
            )}
          </div>

          <div className="filter-group">
            <div className="filter-options">
              <label>
                <input
                  type="checkbox"
                  checked={enStock}
                  onChange={() => modifier({ enStock: enStock ? '' : '1' })}
                />
                En stock uniquement
              </label>
            </div>
          </div>

          <button
            type="button"
            className="btn-solid btn-block filter-apply filters-close"
            onClick={() => setFiltresOuverts(false)}
          >
            Voir les {articles.length} articles
          </button>
        </aside>

        <div className="catalog-main" ref={listeRef}>
          <div className="catalog-bar">
            <p className="catalog-count">
              <strong>{articles.length}</strong> article{articles.length > 1 ? 's' : ''}
              {q && (
                <>
                  {' '}
                  pour <strong>« {q} »</strong>
                </>
              )}
            </p>
            <div className="catalog-tools">
              <button
                type="button"
                className="btn-line btn-sm filter-open"
                onClick={() => setFiltresOuverts(true)}
                aria-expanded={filtresOuverts}
              >
                <Icon name="filter" size={16} /> Filtrer
              </button>
              <div className="select">
                <label htmlFor="tri" className="visually-hidden">
                  Trier les articles
                </label>
                <select
                  id="tri"
                  value={sort}
                  onChange={(e) => modifier({ sort: e.target.value })}
                >
                  {SORTS.map(([valeur, libelle]) => (
                    <option key={valeur} value={valeur}>
                      {libelle}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {filtresActifs && (
            <div className="chips">
              {rayonActif && (
                <span className="chip">
                  {rayonActif.nom}
                  <button
                    type="button"
                    aria-label="Retirer le filtre rayon"
                    onClick={() => choisirRayon('')}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              )}
              {sousCategorieActive && (
                <span className="chip">
                  {sousCategorieActive.nom}
                  <button
                    type="button"
                    aria-label="Retirer le filtre sous-catégorie"
                    onClick={() => choisirSousCategorie('')}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              )}
              {marquesSel.map((m) => (
                <span className="chip" key={m}>
                  {m}
                  <button
                    type="button"
                    aria-label={`Retirer la marque ${m}`}
                    onClick={() => basculerMarque(m)}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              ))}
              {(prixMin || prixMax) && (
                <span className="chip">
                  {prixMin ? `Dès ${formatPrix(prixMin)}` : ''}
                  {prixMin && prixMax ? ' · ' : ''}
                  {prixMax ? `Jusqu\u2019à ${formatPrix(prixMax)}` : ''}
                  <button
                    type="button"
                    aria-label="Retirer le filtre de prix"
                    onClick={() => modifier({ prixMin: '', prixMax: '' })}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              )}
              {enStock && (
                <span className="chip">
                  En stock
                  <button
                    type="button"
                    aria-label="Retirer le filtre disponibilité"
                    onClick={() => modifier({ enStock: '' })}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              )}
            </div>
          )}

          {erreur && <div className="notice">{erreur}</div>}
          {erreurFacets && !erreur && (
            <div className="notice">Les filtres n&apos;ont pas pu être chargés.</div>
          )}

          {chargement ? (
            <div className="pgrid" aria-busy="true" aria-label="Chargement des articles">
              {Array.from({ length: 8 }).map((_, i) => (
                <div className="skeleton-card" key={i}>
                  <div className="skeleton" />
                  <div className="skeleton line" />
                  <div className="skeleton line short" />
                </div>
              ))}
            </div>
          ) : articles.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <Icon name="search" size={24} />
              </span>
              <h2>Aucun article ne correspond.</h2>
              <p>
                Essayez un autre rayon ou élargissez la fourchette de prix : le
                catalogue compte {facets?.total ?? 'plusieurs'} références.
              </p>
              <button type="button" className="btn-solid" onClick={reinitialiser}>
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <>
              <div className="pgrid">
                {affiches.map((article) => (
                  <ProductCard
                    key={article._id}
                    article={article}
                    rayon={rayonActif?.nom}
                  />
                ))}
              </div>

              {visibles < articles.length && (
                <div className="load-more">
                  <button
                    type="button"
                    className="btn-line"
                    onClick={() => setVisibles((v) => v + PAGE)}
                  >
                    Afficher {Math.min(PAGE, articles.length - visibles)} articles de
                    plus
                  </button>
                  <p>
                    {visibles} sur {articles.length}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
