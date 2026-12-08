const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/user');
const requireAuth = require('../middleware/auth');
const { parse, schemas } = require('../validators');
const { envoyerEmailActivation } = require('../services/mailer');

const router = express.Router();

// Secret de signature : JWT_SECRET (projet) ou SECRET (atelier), au choix.
const secret = () => process.env.JWT_SECRET || process.env.SECRET;

// Base publique de l'API, utilisée pour construire le lien d'activation.
function baseApiUrl() {
  const declared = (process.env.API_URL || '').trim().replace(/\/+$/, '');
  if (declared) return declared.endsWith('/api') ? declared : `${declared}/api`;
  return `http://localhost:${process.env.PORT || 4000}/api`;
}

// Token d'activation : JWT signé, valable 24 h, limité à cet usage.
function creerLienActivation(user) {
  const token = jwt.sign(
    { id: String(user._id), iduser: String(user._id), purpose: 'activation' },
    secret(),
    { expiresIn: '24h' }
  );
  return `${baseApiUrl()}/users/activate/${token}`;
}

// Page HTML affichée dans le navigateur après le clic sur le lien.
function pageActivation(titre, message, { succes = true } = {}) {
  const login = `${(process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '')}/login`;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titre} — KANZ</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f6f4f0;font-family:Arial,Helvetica,sans-serif;color:#1b1b1b">
  <main style="max-width:460px;padding:40px 28px;text-align:center;background:#fff;border:1px solid #e4e0d8;border-radius:14px;margin:24px">
    <h1 style="font-size:22px;margin:0 0 12px">${titre}</h1>
    <p style="font-size:15px;line-height:1.6;color:#4a4a4a;margin:0 0 24px">${message}</p>
    <a href="${login}" style="display:inline-block;background:#1b1b1b;color:#fff;text-decoration:none;padding:13px 22px;border-radius:8px;font-size:15px">
      ${succes ? 'Se connecter' : 'Retour à la connexion'}
    </a>
  </main>
</body></html>`;
}

// Limite les tentatives pour ralentir le bruteforce
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives, réessayez dans quelques minutes' },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Inscription
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { nom, email, password } = req.body || {};

    if (!nom || !email || !password) {
      return res.status(400).json({ message: 'Tous les champs sont obligatoires' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res
        .status(400)
        .json({ message: 'Le mot de passe doit contenir au moins 8 caractères' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Adresse email invalide' });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé' });
    }

    const hash = await bcrypt.hash(password, 10);
    // isActive vaut false par défaut : la connexion reste refusée jusqu'à activation.
    const user = await User.create({ nom, email, password: hash });

    const lien = creerLienActivation(user);
    let emailSent = true;
    try {
      await envoyerEmailActivation(user, lien);
    } catch (error) {
      // Le compte existe déjà : un échec d'envoi ne doit pas annuler l'inscription.
      emailSent = false;
      console.error('activation email error:', error.message);
    }

    res.status(201).json({
      success: true,
      emailSent,
      id: user._id,
      nom: user.nom,
      email: user.email,
      role: user.role,
      message: emailSent
        ? 'Compte créé. Consultez votre email pour l\'activer.'
        : 'Compte créé, mais l\'email d\'activation n\'a pas pu être envoyé. Réessayez depuis la page de connexion.',
      // En développement uniquement : permet de tester sans configuration SMTP.
      ...(emailSent || process.env.NODE_ENV === 'production' ? {} : { activationUrl: lien }),
    });
  } catch (error) {
    console.error('register error:', error.message);
    res.status(500).json({ message: "Impossible de créer le compte" });
  }
});

// Connexion
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        code: 'ACCOUNT_INACTIVE',
        message: 'Compte non activé. Ouvrez l\'email d\'activation ou demandez-en un nouveau.',
      });
    }

    if (!secret()) {
      console.error('JWT_SECRET (ou SECRET) manquant dans les variables d\'environnement');
      return res.status(500).json({ message: 'Configuration serveur invalide' });
    }

    const token = jwt.sign(
      { id: user._id, name: user.nom, role: user.role },
      secret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    res.status(200).json({
      success: true,
      token,
      user: { id: user._id, nom: user.nom, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('login error:', error.message);
    res.status(500).json({ message: 'Connexion impossible' });
  }
});

// Activation du compte par le lien reçu par email.
router.get('/activate/:token', async (req, res) => {
  const { token } = req.params;
  let payload;
  try {
    payload = jwt.verify(token, secret());
  } catch (error) {
    const expire = error.name === 'TokenExpiredError';
    return res.status(400).send(
      pageActivation(
        expire ? 'Lien expiré' : 'Lien invalide',
        expire
          ? 'Ce lien d\'activation a plus de 24 heures. Demandez un nouvel email depuis la page de connexion.'
          : 'Ce lien d\'activation n\'est pas valide. Demandez un nouvel email depuis la page de connexion.',
        { succes: false }
      )
    );
  }

  // Un jeton de connexion ne doit pas pouvoir servir de lien d'activation.
  if (payload.purpose !== 'activation') {
    return res.status(400).send(
      pageActivation('Lien invalide', 'Ce lien n\'est pas un lien d\'activation.', {
        succes: false,
      })
    );
  }

  try {
    const user = await User.findById(payload.id || payload.iduser);
    if (!user) {
      return res
        .status(404)
        .send(pageActivation('Compte introuvable', 'Ce compte n\'existe plus.', { succes: false }));
    }

    if (!user.isActive) {
      user.isActive = true;
      await user.save();
    }

    return res.send(
      pageActivation(
        'Compte activé',
        'Votre compte est maintenant actif. Vous pouvez vous connecter.',
        { succes: true }
      )
    );
  } catch (error) {
    console.error('activate error:', error.message);
    return res
      .status(500)
      .send(pageActivation('Erreur serveur', 'Réessayez dans quelques instants.', { succes: false }));
  }
});

// Renvoi de l'email d'activation (lien précédent expiré ou email perdu).
router.post('/resend-activation', authLimiter, async (req, res) => {
  try {
    const { email } = req.body || {};
    if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Adresse email invalide' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'Aucun compte avec cet email' });
    }
    if (user.isActive) {
      return res.status(400).json({ message: 'Ce compte est déjà activé. Connectez-vous.' });
    }

    const lien = creerLienActivation(user);
    await envoyerEmailActivation(user, lien);

    res.status(200).json({
      success: true,
      message: 'Un nouvel email d\'activation vient d\'être envoyé.',
    });
  } catch (error) {
    console.error('resend activation error:', error.message);
    res.status(502).json({
      message: 'Impossible d\'envoyer l\'email pour le moment. Réessayez plus tard.',
    });
  }
});

// Profil du compte connecté (restaure la session après un rafraîchissement)
router.get('/me', requireAuth, async (req, res) => {
  try {
    if (req.user.service) return res.status(403).json({ message: 'Compte de service' });
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'Compte introuvable' });
    res.status(200).json({
      id: user._id,
      nom: user.nom,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    });
  } catch (error) {
    console.error('me error:', error.message);
    res.status(500).json({ message: 'Impossible de charger le profil' });
  }
});

// Mettre à jour le nom et l'email
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { nom, email } = parse(schemas.updateProfileSchema, req.body);
    if (req.user.service) return res.status(403).json({ message: 'Compte de service' });

    const taken = await User.findOne({ email, _id: { $ne: req.user.id } });
    if (taken) return res.status(409).json({ message: 'Cet email est déjà utilisé' });

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { nom, email } },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ message: 'Compte introuvable' });

    res.status(200).json({
      id: user._id,
      nom: user.nom,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error('profile update error:', error.message);
    res.status(500).json({ message: 'Impossible de mettre à jour le profil' });
  }
});

// Changer le mot de passe
router.put('/password', requireAuth, authLimiter, async (req, res) => {
  try {
    const { currentPassword, newPassword } = parse(schemas.changePasswordSchema, req.body);
    if (req.user.service) return res.status(403).json({ message: 'Compte de service' });

    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ message: 'Compte introuvable' });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ message: 'Mot de passe actuel incorrect' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.status(200).json({ message: 'Mot de passe mis à jour' });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error('password update error:', error.message);
    res.status(500).json({ message: 'Impossible de modifier le mot de passe' });
  }
});

module.exports = router;
