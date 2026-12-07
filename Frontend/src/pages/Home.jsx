import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import api from '../api';
import ProductCard from '../components/ui/ProductCard';
import { Icon } from '../components/ui/Icon';
import { useFacets } from '../hooks/useFacets';
import { formatPrix, imageUrl } from '../lib/format';

function choisirHero(articles, rayons) {
  const trouver = (motif) =>
    articles.find(
      (a) =>
        (a.qtestock || 0) > 0 &&
        a.imageart &&
        new RegExp(motif, 'i').test(
          `${a.designation} ${a.scategorieID?.nomscategorie || ''}`
        )
    );

  const picks = [
    trouver('smartphone|galaxy|téléphone|portable'),
    trouver('maquillage|soin|beauté|crème|parfum'),
    trouver('haltère|fitness|sport|gym'),
  ].filter(Boolean);

  if (picks.length === 3) return picks;
  return articles.filter((a) => (a.qtestock || 0) > 0 && a.imageart).slice(0, 3);
}

function selectionMaison(articles, rayons) {
  const rayonDe = new Map();
  rayons.forEach((r) => r.scategories.forEach((s) => rayonDe.set(String(s._id), r.nom)));

  const dispo = articles.filter((a) => (a.qtestock || 0) > 0 && a.imageart);
  const groupes = new Map();
  for (const a of dispo) {
    const rayon = rayonDe.get(String(a.scategorieID?._id)) || 'Autres';
    if (!groupes.has(rayon)) groupes.set(rayon, []);
    groupes.get(rayon).push(a);
  }

  // Une pièce par rayon d'abord, puis on complète : la sélection couvre
  // vraiment les cinq rayons au lieu de répéter les mêmes écrans.
  const choix = [];
  const files = [...groupes.values()];
  let index = 0;
  while (choix.length < 8 && files.some((f) => f.length > index)) {
    for (const file of files) {
      if (choix.length >= 8) break;
      const article = file[index];
      if (article && !choix.includes(article)) choix.push(article);
    }
    index += 1;
  }
  return choix;
}

export default function Home() {
  const { data: facets } = useFacets();
  const [articles, setArticles] = useState([]);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    let vivant = true;
    api
      .get('/articles?limit=500&sort=recent')
      .then((res) => vivant && setArticles(res.data))
      .catch(() => vivant && setArticles([]))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
  }, []);

  const rayons = facets?.rayons || [];
  const hero = useMemo(
    () => choisirHero(articles, rayons).slice(0, 3),
    [articles, rayons]
  );
  const selection = useMemo(
    () => selectionMaison(articles, rayons),
    [articles, rayons]
  );
  const epicerie = useMemo(() => {
    const rayon = rayons.find((r) => /superette|épicerie|epicerie/i.test(r.nom));
    const ids = new Set((rayon?.scategories || []).map((s) => String(s._id)));
    return articles
      .filter((a) => ids.has(String(a.scategorieID?._id)) && (a.qtestock || 0) > 0)
      .sort((a, b) => (a.prix || 0) - (b.prix || 0))
      .slice(0, 6);
  }, [articles, rayons]);
  const rayonEpicerie = rayons.find((r) =>
    /superette|épicerie|epicerie/i.test(r.nom)
  );
  const marques = (facets?.marques || []).slice(0, 10);

  // Pour la vitrine des rayons, on préfère une photo produit nette à la bannière
  // promotionnelle parfois fournie comme image de catégorie.
  const imageParRayon = useMemo(() => {
    const table = new Map();
    for (const rayon of rayons) {
      const ids = new Set(rayon.scategories.map((s) => String(s._id)));
      const candidats = articles
        .filter(
          (a) =>
            ids.has(String(a.scategorieID?._id)) &&
            (a.qtestock || 0) > 0 &&
            Boolean(a.imageart)
        )
        .sort((a, b) => (b.prix || 0) - (a.prix || 0));
      table.set(String(rayon._id), candidats[0]?.imageart || rayon.image || '');
    }
    return table;
  }, [articles, rayons]);

  const [heroGrand, ...heroPetits] = hero;

  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <h1>
              Le quotidien,
              <br />
              <em>choisi</em> avec soin.
            </h1>
            <p className="hero-lede">
              Électronique, informatique, sport, beauté et épicerie : un seul magasin,
              des prix tenus et des stocks vérifiés à la commande.
            </p>
            <div className="hero-actions">
              <Link to="/articles" className="btn-solid">
                Parcourir la boutique <Icon name="arrow-right" size={17} className="arrow" />
              </Link>
              <a href="#rayons" className="btn-line">
                Voir les rayons
              </a>
            </div>
            <div className="hero-facts">
              <span>
                <Icon name="truck" size={16} /> Livraison 7 DT
              </span>
              <span>
                <Icon name="cash" size={16} /> Offerte dès 250 DT
              </span>
              <span>
                <Icon name="box" size={16} /> Paiement à la livraison
              </span>
            </div>
          </div>

          <div className="hero-mosaic">
            {hero.length === 0 && chargement && (
              <>
                <div className="skeleton hero-tile hero-tile--main" />
                <div className="skeleton hero-tile" />
                <div className="skeleton hero-tile" />
              </>
            )}
            {heroGrand && (
              <Link to={`/article/${heroGrand._id}`} className="hero-tile hero-tile--main">
                <img
                  src={imageUrl(heroGrand.imageart, 900)}
                  alt={heroGrand.designation}
                  width="900"
                  height="900"
                />
                <div className="hero-tile-meta" title={heroGrand.designation}>
                  <span>{heroGrand.marque}</span>
                  <span className="price">{formatPrix(heroGrand.prix)}</span>
                </div>
              </Link>
            )}
            {heroPetits.filter(Boolean).map((article) => (
              <Link
                to={`/article/${article._id}`}
                className="hero-tile"
                key={article._id}
              >
                <img
                  src={imageUrl(article.imageart, 500)}
                  alt={article.designation}
                  width="500"
                  height="500"
                />
                <div className="hero-tile-meta" title={article.designation}>
                  <span>{article.marque}</span>
                  <span className="price">{formatPrix(article.prix)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="rayons">
        <div className="shell">
          <div className="section-head">
            <div>
              <h2>Cinq rayons, une même maison.</h2>
            </div>
            <div>
              <p>
                De l&apos;écran du salon au paquet de farine, tout se commande au même
                endroit et arrive dans le même sac.
              </p>
              <Link to="/articles" className="link-arrow" style={{ marginTop: 12 }}>
                Tout le catalogue <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </div>

          <div className="cat-grid">
            {rayons.map((rayon) => (
              <Link
                to={`/articles?categorie=${rayon._id}`}
                className="cat-card"
                key={rayon._id}
              >
                {imageParRayon.get(String(rayon._id)) && (
                  <img
                    src={imageUrl(imageParRayon.get(String(rayon._id)), 700)}
                    alt=""
                    loading="lazy"
                  />
                )}
                <span className="cat-card-arrow">
                  <Icon name="arrow-up-right" size={15} />
                </span>
                <div className="cat-card-body">
                  <h3>{rayon.nom}</h3>
                  <p>
                    {rayon.count} article{rayon.count > 1 ? 's' : ''} ·{' '}
                    {rayon.scategories.map((s) => s.nom).slice(0, 2).join(', ')}
                  </p>
                </div>
              </Link>
            ))}
            {rayons.length === 0 && chargement && (
              <>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div className="skeleton cat-card" key={i} />
                ))}
              </>
            )}
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="shell">
          <div className="section-head">
            <div>
              <h2>La sélection de la maison.</h2>
            </div>
            <div>
              <p>
                Huit pièces disponibles immédiatement, choisies pour leur prix juste
                dans chaque rayon.
              </p>
              <Link to="/articles" className="link-arrow" style={{ marginTop: 12 }}>
                Voir toute la boutique <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </div>

          <div className="pgrid">
            {selection.map((article) => (
              <ProductCard key={article._id} article={article} />
            ))}
            {selection.length === 0 &&
              chargement &&
              [0, 1, 2, 3].map((i) => (
                <div className="skeleton-card" key={i}>
                  <div className="skeleton" />
                  <div className="skeleton line" />
                  <div className="skeleton line short" />
                </div>
              ))}
          </div>
        </div>
      </section>

      <section className="section section--pine">
        <div className="shell">
          <div className="manifesto">
            <h2>
              Tout ce qu&apos;il faut,
              <br />
              <em>rien de trop.</em>
            </h2>
            <div className="manifesto-copy">
              <p>
                Nous préférons un catalogue court et bien tenu à un rayon infini.
                Chaque référence est en stock, chaque prix est celui payé à la
                livraison.
              </p>
              <Link to="/livraison" className="link-arrow">
                Livraison et paiement <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </div>

          <div className="brand-line" aria-label="Marques disponibles">
            {marques.map((m) => (
              <span key={m.nom}>{m.nom}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell split-feature">
          <div className="split-feature-copy">
            <h2>L&apos;épicerie, sans détour.</h2>
            <p>
              Le panier de la semaine au prix du magasin : farine, lait, thon, eau
              minérale. Pas de lot surprise, pas de prix gonflé avant remise.
            </p>
            {rayonEpicerie && (
              <Link to={`/articles?categorie=${rayonEpicerie._id}`} className="btn-solid">
                Voir l&apos;épicerie <Icon name="arrow-right" size={17} className="arrow" />
              </Link>
            )}
          </div>

          <div className="grocery-grid">
            {epicerie.map((article) => (
              <Link
                to={`/article/${article._id}`}
                className="grocery-item"
                key={article._id}
              >
                <img
                  src={imageUrl(article.imageart, 400)}
                  alt={article.designation}
                  loading="lazy"
                />
                <div>
                  <h3>{article.designation}</h3>
                  <span className="price">{formatPrix(article.prix)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="shell">
        <section className="services" aria-label="Nos engagements">
          <div className="service">
            <span className="service-icon">
              <Icon name="truck" size={21} />
            </span>
            <div>
              <h3>Livraison à 7 DT</h3>
              <p>Offerte à partir de 250 DT, partout en Tunisie.</p>
            </div>
          </div>
          <div className="service">
            <span className="service-icon">
              <Icon name="cash" size={21} />
            </span>
            <div>
              <h3>Paiement à la livraison</h3>
              <p>Vous réglez au livreur, une fois le colis en main.</p>
            </div>
          </div>
          <div className="service">
            <span className="service-icon">
              <Icon name="box" size={21} />
            </span>
            <div>
              <h3>Stock vérifié</h3>
              <p>Le stock est décrémenté au moment exact de la commande.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
