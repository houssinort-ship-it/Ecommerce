const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    article: { type: mongoose.Schema.Types.ObjectId, ref: "article" },
    reference: String,
    designation: String,
    marque: String,
    imageart: String,
    prix: { type: Number, required: true, min: 0 },
    quantite: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    numero: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    sousTotal: { type: Number, required: true, min: 0 },
    livraison: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    adresse: {
      nom: { type: String, required: true },
      email: { type: String, required: true },
      telephone: { type: String, required: true },
      adresse: { type: String, required: true },
      ville: { type: String, required: true },
      codePostal: { type: String, required: true },
      pays: { type: String, default: "Tunisie" },
      notes: { type: String, default: "" },
    },
    paiement: { type: String, enum: ["livraison"], default: "livraison" },
    statut: {
      type: String,
      enum: ["en_attente", "confirmee", "expediee", "livree", "annulee"],
      default: "en_attente",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("order", orderSchema);
