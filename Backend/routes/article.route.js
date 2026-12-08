const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Article = require('../models/article');
const Scategorie = require('../models/scategorie');
const Categorie = require('../models/categorie');
const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');

// Créer un nouvel article (protégé)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { reference, designation, prix, marque, qtestock, imageart, scategorieID } = req.body;
  try {
    const newArticle = new Article({ reference, designation, prix, marque, qtestock, imageart, scategorieID });
    await newArticle.save();
    res.status(201).json(newArticle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});
// liste des marques sans doublons
// (doit être placée AVANT la route '/:articleId', sinon "marques" serait pris pour un id)
router.get('/marques', async (req, res) => {
  try {
      const marques = await Article.distinct("marque");
      res.status(200).json(marques.sort());
} catch (error) {
      res.status(404).json({ message: error.message });
}
});
// chercher un article par sa référence
router.get('/ref/:reference', async (req, res) => {
  try {
      const art = await Article.findOne({ reference: req.params.reference }).populate("scategorieID").exec();
  if (!art) return res.status(404).json({ message: "Aucun article avec cette référence" });
      res.status(200).json(art);
} catch (error) {
      res.status(404).json({ message: error.message });
}
});

// Facettes du catalogue : marques, rayons et fourchette de prix.
// (placée AVANT /:articleId pour ne pas être interprétée comme un id)
router.get('/facets', async (req, res) => {
  try {
    const [marquesAgg, prixAgg, scategories, categories, parScategorie] = await Promise.all([
      Article.aggregate([
        { $match: { marque: { $nin: [null, ''] } } },
        { $group: { _id: '$marque', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Article.aggregate([
        { $match: { prix: { $gt: 0 } } },
        { $group: { _id: null, min: { $min: '$prix' }, max: { $max: '$prix' }, count: { $sum: 1 } } },
      ]),
      Scategorie.find({}, '_id nomscategorie categorieID').lean(),
      Categorie.find({}, '_id nomcategorie imagecategorie').lean(),
      Article.aggregate([{ $group: { _id: '$scategorieID', count: { $sum: 1 } } }]),
    ]);

    const compteParScat = new Map(parScategorie.map((r) => [String(r._id), r.count]));

    const rayons = categories
      .map((cat) => {
        const subs = scategories
          .filter((s) => s.categorieID && String(s.categorieID) === String(cat._id))
          .map((s) => ({
            _id: s._id,
            nom: s.nomscategorie,
            count: compteParScat.get(String(s._id)) || 0,
          }))
          .filter((s) => s.count > 0);
        return {
          _id: cat._id,
          nom: cat.nomcategorie,
          image: cat.imagecategorie || '',
          count: subs.reduce((sum, s) => sum + s.count, 0),
          scategories: subs,
        };
      })
      .filter((cat) => cat.count > 0)
      .sort((a, b) => b.count - a.count);

    res.status(200).json({
      marques: marquesAgg
        .filter((m) => /[a-zÀ-ɏ]/i.test(String(m._id)))
        .map((m) => ({ nom: m._id, count: m.count })),
      rayons,
      prixMin: prixAgg[0]?.min || 0,
      prixMax: prixAgg[0]?.max || 0,
      total: prixAgg[0]?.count || 0,
    });
  } catch (error) {
    console.error('facets error:', error.message);
    res.status(500).json({ message: 'Impossible de charger les filtres' });
  }
});

const REGEX_SPECIAL = '.*+?^${}()|[]' + String.fromCharCode(92);

function escapeRegExp(value) {
  return Array.from(String(value))
    .map((ch) => (REGEX_SPECIAL.includes(ch) ? String.fromCharCode(92) + ch : ch))
    .join('');
}

const SORTS = {
  recent: { _id: -1 },
  'prix-asc': { prix: 1, _id: -1 },
  'prix-desc': { prix: -1, _id: -1 },
  nom: { designation: 1 },
  marque: { marque: 1, designation: 1 },
};

// Liste protégée (JWT requis) : utilisée par la page « catalogue protégé ».
// La liste publique GET / reste ouverte à la boutique et aux tools MCP.
router.get('/protege', requireAuth, async (req, res) => {
  try {
    if (req.user.service) {
      return res.status(403).json({ message: 'Compte de service non autorisé' });
    }
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const [articles, total] = await Promise.all([
      Article.find({})
        .sort({ _id: -1 })
        .limit(limit)
        .populate('scategorieID'),
      Article.countDocuments(),
    ]);
    res.status(200).json({ total, articles });
  } catch (error) {
    console.error('protected articles:', error.message);
    res.status(500).json({ message: 'Impossible de charger les articles' });
  }
});

// Liste des articles avec recherche, filtres et tri.
// Les paramètres sont facultatifs : sans paramètre, le comportement d'origine
// (200 articles les plus récents) est conservé pour le serveur MCP.
router.get('/', async (req, res) => {
  try {
    const { q, marque, categorie, scategorie, prixMin, prixMax, enStock, sort } = req.query;
    const filtre = {};

    if (q && String(q).trim()) {
      const motif = escapeRegExp(String(q).trim().slice(0, 80));
      const re = new RegExp(motif, 'i');
      filtre.$or = [{ designation: re }, { marque: re }, { reference: re }];
    }
    if (marque) {
      const liste = String(marque).split(',').map((m) => m.trim()).filter(Boolean).slice(0, 20);
      if (liste.length) filtre.marque = { $in: liste };
    }
    if (scategorie && mongoose.isValidObjectId(scategorie)) {
      filtre.scategorieID = scategorie;
    } else if (categorie && mongoose.isValidObjectId(categorie)) {
      // Les sous-catégories historiques stockent categorieID en chaîne : une
      // requête Mongoose le casterait en ObjectId et ne trouverait rien. On
      // interroge la collection brute en acceptant les deux formats.
      const subs = await Scategorie.collection
        .find({
          categorieID: {
            $in: [categorie, new mongoose.Types.ObjectId(categorie)],
          },
        })
        .project({ _id: 1 })
        .toArray();
      filtre.scategorieID = { $in: subs.map((s) => s._id) };
    }
    if (prixMin !== undefined || prixMax !== undefined) {
      filtre.prix = {};
      if (Number.isFinite(Number(prixMin))) filtre.prix.$gte = Number(prixMin);
      if (Number.isFinite(Number(prixMax))) filtre.prix.$lte = Number(prixMax);
      if (!Object.keys(filtre.prix).length) delete filtre.prix;
    }
    if (enStock === '1' || enStock === 'true') filtre.qtestock = { $gt: 0 };

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 500);
    const articles = await Article.find(filtre, null, {
      sort: SORTS[sort] || SORTS.recent,
      limit,
    }).populate('scategorieID');

    res.status(200).json(articles);
  } catch (error) {
    console.error('list articles:', error.message);
    res.status(500).json({ message: 'Impossible de charger les articles' });
  }
});

// Un article par id
router.get('/:articleId', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.articleId)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }
  try {
    const art = await Article.findById(req.params.articleId).populate('scategorieID');
    if (!art) return res.status(404).json({ message: 'Article introuvable' });
    res.status(200).json(art);
  } catch (error) {
    res.status(400).json({ message: 'Requête invalide' });
  }
});

// Modifier un article (protégé)
router.put('/:articleId', requireAuth, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.articleId)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }
  try {
    // Liste blanche des champs modifiables (évite le mass assignment)
    const { reference, designation, prix, marque, qtestock, imageart, scategorieID } = req.body;
    const update = { reference, designation, prix, marque, qtestock, imageart, scategorieID };
    Object.keys(update).forEach((k) => update[k] === undefined && delete update[k]);

    const art = await Article.findByIdAndUpdate(req.params.articleId, { $set: update }, {
      new: true,
      runValidators: true,
    });
    if (!art) return res.status(404).json({ message: 'Article introuvable' });
    res.status(200).json(art);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Supprimer un article (protégé)
router.delete('/:articleId', requireAuth, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.articleId)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }
  try {
    const art = await Article.findByIdAndDelete(req.params.articleId);
    if (!art) return res.status(404).json({ message: 'Article introuvable' });
    res.status(200).json({ message: 'article deleted successfully.' });
  } catch (error) {
    res.status(400).json({ message: 'Requête invalide' });
  }
});

module.exports = router;
