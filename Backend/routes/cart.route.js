const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Article = require("../models/article");
const requireAuth = require("../middleware/auth");
const { parse, schemas } = require("../validators");
const { getOrCreateCart, buildCart } = require("../services/cart");

// Toutes les routes du panier exigent un utilisateur connecté.
// Le panier est identifié par req.user.id : un client ne peut donc jamais
// atteindre le panier d'un autre compte, même en changeant l'URL.
router.use(requireAuth);

// Le panier et les commandes sont strictement personnels : la clé de service
// du serveur MCP ne peut pas les lire.
router.use((req, res, next) => {
  if (req.user.service) return res.status(403).json({ message: 'Compte de service non autorisé' });
  return next();
});

// Panier courant (créé à la première visite)
router.get("/", async (req, res) => {
  try {
    res.status(200).json(await buildCart(req.user.id));
  } catch (error) {
    console.error("cart get:", error.message);
    res.status(500).json({ message: "Impossible de charger le panier" });
  }
});

// Ajouter un article (ou augmenter sa quantité)
router.post("/items", async (req, res) => {
  try {
    const { articleId, quantite } = parse(schemas.addCartItemSchema, req.body);

    if (!mongoose.isValidObjectId(articleId)) {
      return res.status(400).json({ message: "Identifiant invalide" });
    }

    const article = await Article.findById(articleId);
    if (!article) return res.status(404).json({ message: "Article introuvable" });

    const stock = article.qtestock || 0;
    if (stock <= 0) {
      return res.status(409).json({ message: "Cet article est indisponible" });
    }

    const cart = await getOrCreateCart(req.user.id);
    const line = cart.items.find((item) => String(item.article) === String(articleId));
    const wanted = (line ? line.quantite : 0) + quantite;

    if (wanted > stock) {
      // On plafonne à la quantité réellement disponible.
      if (line) line.quantite = stock;
      else cart.items.push({ article: articleId, quantite: stock });
      await cart.save();
      return res.status(200).json({
        ...(await buildCart(req.user.id)),
        message: `Stock limité : ${stock} exemplaire(s) disponible(s)`,
      });
    }

    if (line) line.quantite = wanted;
    else cart.items.push({ article: articleId, quantite: wanted });
    await cart.save();

    res.status(200).json(await buildCart(req.user.id));
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("cart add:", error.message);
    res.status(500).json({ message: "Impossible d'ajouter l'article au panier" });
  }
});

// Modifier la quantité d'une ligne (0 = suppression)
router.patch("/items/:articleId", async (req, res) => {
  try {
    const { quantite } = parse(schemas.updateCartItemSchema, req.body);
    const { articleId } = req.params;
    if (!mongoose.isValidObjectId(articleId)) {
      return res.status(400).json({ message: "Identifiant invalide" });
    }

    const cart = await getOrCreateCart(req.user.id);
    const line = cart.items.find((item) => String(item.article) === String(articleId));
    if (!line) return res.status(404).json({ message: "Article absent du panier" });

    if (quantite === 0) {
      cart.items = cart.items.filter((item) => String(item.article) !== String(articleId));
      await cart.save();
      return res.status(200).json(await buildCart(req.user.id));
    }

    const article = await Article.findById(articleId);
    if (!article) {
      cart.items = cart.items.filter((item) => String(item.article) !== String(articleId));
      await cart.save();
      return res.status(200).json(await buildCart(req.user.id));
    }

    const stock = article.qtestock || 0;
    line.quantite = Math.min(quantite, Math.max(stock, 1));
    await cart.save();
    res.status(200).json(await buildCart(req.user.id));
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("cart patch:", error.message);
    res.status(500).json({ message: "Impossible de mettre à jour le panier" });
  }
});

// Retirer un article
router.delete("/items/:articleId", async (req, res) => {
  try {
    const { articleId } = req.params;
    if (!mongoose.isValidObjectId(articleId)) {
      return res.status(400).json({ message: "Identifiant invalide" });
    }
    const cart = await getOrCreateCart(req.user.id);
    cart.items = cart.items.filter((item) => String(item.article) !== String(articleId));
    await cart.save();
    res.status(200).json(await buildCart(req.user.id));
  } catch (error) {
    console.error("cart delete:", error.message);
    res.status(500).json({ message: "Impossible de retirer l'article" });
  }
});

// Vider le panier
router.delete("/", async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    cart.items = [];
    await cart.save();
    res.status(200).json(await buildCart(req.user.id));
  } catch (error) {
    console.error("cart clear:", error.message);
    res.status(500).json({ message: "Impossible de vider le panier" });
  }
});

module.exports = router;
