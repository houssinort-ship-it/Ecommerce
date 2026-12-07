const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const router = express.Router();

const Article = require("../models/article");
const Cart = require("../models/cart");
const Order = require("../models/order");
const requireAuth = require("../middleware/auth");
const { parse, schemas } = require("../validators");
const { buildCart } = require("../services/cart");

// Politique de livraison de la démo (affichée dans le tunnel de commande)
const FRAIS_LIVRAISON = 7;
const SEUIL_LIVRAISON_OFFERTE = 250;

router.use(requireAuth);

// Le panier et les commandes sont strictement personnels : la clé de service
// du serveur MCP ne peut pas les lire.
router.use((req, res, next) => {
  if (req.user.service) return res.status(403).json({ message: 'Compte de service non autorisé' });
  return next();
});

function numeroCommande() {
  const date = new Date();
  const yymmdd = `${String(date.getFullYear()).slice(2)}${String(date.getMonth() + 1).padStart(2, "0")}${String(
    date.getDate()
  ).padStart(2, "0")}`;
  return `CMD-${yymmdd}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

// Passer commande à partir du panier enregistré (paiement à la livraison)
router.post("/", async (req, res) => {
  try {
    const { adresse } = parse(schemas.orderSchema, req.body);

    const cart = await buildCart(req.user.id);
    if (!cart.items.length) {
      return res.status(400).json({ message: "Votre panier est vide" });
    }

    // Vérification du stock réel avant toute écriture
    const articles = await Article.find({
      _id: { $in: cart.items.map((item) => item.article._id) },
    });

    for (const line of cart.items) {
      const article = articles.find((a) => String(a._id) === String(line.article._id));
      if (!article) {
        return res.status(409).json({ message: `« ${line.article.designation} » n'existe plus` });
      }
      if ((article.qtestock || 0) < line.quantite) {
        return res.status(409).json({
          message: `Stock insuffisant pour « ${article.designation} » (${article.qtestock || 0} restant)`,
        });
      }
    }

    const sousTotal = Math.round(cart.sousTotal * 100) / 100;
    const livraison = sousTotal >= SEUIL_LIVRAISON_OFFERTE ? 0 : FRAIS_LIVRAISON;
    const total = Math.round((sousTotal + livraison) * 100) / 100;

    // Décrément conditionnel : impossible de vendre plus que le stock
    const decremented = [];
    for (const line of cart.items) {
      const result = await Article.updateOne(
        { _id: line.article._id, qtestock: { $gte: line.quantite } },
        { $inc: { qtestock: -line.quantite } }
      );
      if (result.modifiedCount !== 1) {
        await Promise.all(
          decremented.map(({ id, quantite }) =>
            Article.updateOne({ _id: id }, { $inc: { qtestock: quantite } })
          )
        );
        return res.status(409).json({ message: "Un article a été vendu entre-temps, vérifiez le panier" });
      }
      decremented.push({ id: line.article._id, quantite: line.quantite });
    }

    const order = await Order.create({
      numero: numeroCommande(),
      user: req.user.id,
      items: cart.items.map((line) => ({
        article: line.article._id,
        reference: line.article.reference,
        designation: line.article.designation,
        marque: line.article.marque,
        imageart: line.article.imageart,
        prix: line.article.prix,
        quantite: line.quantite,
      })),
      sousTotal,
      livraison,
      total,
      adresse,
      paiement: "livraison",
      statut: "en_attente",
    });

    await Cart.updateOne({ user: req.user.id }, { $set: { items: [] } });

    res.status(201).json(order);
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error("order create:", error.message);
    res.status(500).json({ message: "Impossible de finaliser la commande" });
  }
});

// Historique des commandes du compte connecté
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).lean();
    res.status(200).json(orders);
  } catch (error) {
    console.error("orders list:", error.message);
    res.status(500).json({ message: "Impossible de charger les commandes" });
  }
});

// Une commande, uniquement si elle appartient au compte connecté
router.get("/:orderId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(400).json({ message: "Identifiant invalide" });
    }
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user.id }).lean();
    if (!order) return res.status(404).json({ message: "Commande introuvable" });
    res.status(200).json(order);
  } catch (error) {
    console.error("order get:", error.message);
    res.status(500).json({ message: "Impossible de charger la commande" });
  }
});

module.exports = router;
module.exports.FRAIS_LIVRAISON = FRAIS_LIVRAISON;
module.exports.SEUIL_LIVRAISON_OFFERTE = SEUIL_LIVRAISON_OFFERTE;
