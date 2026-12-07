// Validation des entrées API avec Zod.
// Chaque route appelle `parse(schema, req.body)` : en cas d'erreur, une
// exception 400 lisible est levée et renvoyée telle quelle par le contrôleur.
const { z } = require("zod");

const objectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Identifiant invalide");

const email = z.string().trim().toLowerCase().email("Adresse email invalide");

const password = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères")
  .max(72, "Le mot de passe est trop long");

const registerSchema = z.object({
  nom: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(60),
  email,
  password,
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Email et mot de passe requis"),
});

const updateProfileSchema = z.object({
  nom: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(60),
  email,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mot de passe actuel requis"),
  newPassword: password,
});

const addCartItemSchema = z.object({
  articleId: objectId,
  quantite: z.coerce.number().int().min(1, "Quantité minimale : 1").max(99),
});

const updateCartItemSchema = z.object({
  quantite: z.coerce.number().int().min(0, "Quantité invalide").max(99),
});

const updateRoleSchema = z.object({
  role: z.enum(["user", "admin"], {
    message: "Rôle invalide : utilisez « user » ou « admin »",
  }),
});

const orderSchema = z.object({
  adresse: z.object({
    nom: z.string().trim().min(2, "Nom du destinataire requis").max(80),
    email,
    telephone: z
      .string()
      .trim()
      .min(6, "Numéro de téléphone invalide")
      .max(25, "Numéro de téléphone invalide"),
    adresse: z.string().trim().min(5, "Adresse de livraison requise").max(200),
    ville: z.string().trim().min(2, "Ville requise").max(80),
    codePostal: z.string().trim().min(3, "Code postal invalide").max(10),
    pays: z.string().trim().min(2).max(60).default("Tunisie"),
    notes: z.string().trim().max(500).optional().default(""),
  }),
});

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    const first = result.error.issues[0];
    throw new ValidationError(first?.message || "Données invalides");
  }
  return result.data;
}

module.exports = {
  ValidationError,
  parse,
  schemas: {
    registerSchema,
    loginSchema,
    updateProfileSchema,
    changePasswordSchema,
    addCartItemSchema,
    updateCartItemSchema,
    updateRoleSchema,
    orderSchema,
  },
};
