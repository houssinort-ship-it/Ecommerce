const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const User = require('../models/user');
const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const { parse, schemas } = require('../validators');

// Gestion des comptes : réservée aux administrateurs humains. La clé de
// service MCP ne doit pas pouvoir lire les emails des clients.
router.use(requireAuth, requireAdmin);
router.use((req, res, next) => {
  if (req.user.service) {
    return res.status(403).json({ message: 'Compte de service non autorisé' });
  }
  return next();
});

const REGEX_SPECIAL = '.*+?^${}()|[]' + String.fromCharCode(92);

function escapeRegExp(value) {
  return Array.from(String(value))
    .map((ch) => (REGEX_SPECIAL.includes(ch) ? String.fromCharCode(92) + ch : ch))
    .join('');
}

// Liste paginée des comptes, avec recherche par nom ou email.
router.get('/users', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 80);
    const role = req.query.role === 'admin' || req.query.role === 'user' ? req.query.role : null;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);

    const filtre = {};
    if (q) {
      const re = new RegExp(escapeRegExp(q), 'i');
      filtre.$or = [{ nom: re }, { email: re }];
    }
    if (role) filtre.role = role;

    const [users, total, admins] = await Promise.all([
      User.find(filtre, 'nom email role createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filtre),
      User.countDocuments({ role: 'admin' }),
    ]);

    res.status(200).json({
      users,
      total,
      admins,
      page,
      limit,
      pages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    console.error('admin users list:', error.message);
    res.status(500).json({ message: 'Impossible de charger les comptes' });
  }
});

// Promouvoir ou rétrograder un compte.
router.patch('/users/:id/role', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Identifiant invalide' });
    }
    const { role } = parse(schemas.updateRoleSchema, req.body);

    const cible = await User.findById(req.params.id, 'nom email role');
    if (!cible) return res.status(404).json({ message: 'Compte introuvable' });

    if (role === 'user' && cible.role === 'admin') {
      if (String(cible._id) === String(req.user.id)) {
        return res
          .status(409)
          .json({ message: 'Vous ne pouvez pas retirer votre propre rôle administrateur' });
      }
      const admins = await User.countDocuments({ role: 'admin' });
      if (admins <= 1) {
        return res
          .status(409)
          .json({ message: 'Impossible de retirer le dernier administrateur' });
      }
    }

    if (cible.role !== role) {
      await User.updateOne({ _id: cible._id }, { $set: { role } });
    }

    res.status(200).json({
      id: cible._id,
      nom: cible.nom,
      email: cible.email,
      role,
    });
  } catch (error) {
    if (error.status === 400) return res.status(400).json({ message: error.message });
    console.error('admin role update:', error.message);
    res.status(500).json({ message: 'Impossible de modifier le rôle' });
  }
});

module.exports = router;
