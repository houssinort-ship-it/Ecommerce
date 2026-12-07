const Cart = require("../models/cart");

// Un panier appartient toujours à exactement un utilisateur : aucune requête
// ne peut lire ou modifier le panier d'un autre compte (filtrage par user._id).
async function getOrCreateCart(userId) {
  const existing = await Cart.findOne({ user: userId });
  if (existing) return existing;
  return Cart.create({ user: userId, items: [] });
}

// Représentation publique du panier : prix et stocks sont recalculés depuis
// la base (jamais depuis le client) et les articles supprimés sont retirés.
function serializeCart(cart) {
  const items = (cart.items || [])
    .filter((item) => item.article)
    .map((item) => {
      const article = item.article;
      return {
        article: {
          _id: article._id,
          reference: article.reference,
          designation: article.designation,
          marque: article.marque,
          prix: article.prix || 0,
          qtestock: article.qtestock || 0,
          imageart: article.imageart || "",
          scategorieID: article.scategorieID || null,
        },
        quantite: item.quantite,
        ligneTotal: Math.round((article.prix || 0) * item.quantite * 100) / 100,
      };
    });

  const sousTotal = Math.round(items.reduce((sum, i) => sum + i.ligneTotal, 0) * 100) / 100;
  const totalArticles = items.reduce((sum, i) => sum + i.quantite, 0);

  return { items, sousTotal, totalArticles, updatedAt: cart.updatedAt };
}

async function buildCart(userId) {
  const cart = await getOrCreateCart(userId);
  await cart.populate("items.article", "reference designation marque prix qtestock imageart scategorieID");
  return serializeCart(cart);
}

module.exports = { getOrCreateCart, buildCart, serializeCart };
