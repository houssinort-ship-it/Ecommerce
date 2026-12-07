const User = require('../models/user');

// Réservé aux administrateurs. Doit être utilisé APRÈS requireAuth.
// Le rôle est relu en base à chaque écriture : une rétrogradation prend effet
// immédiatement, sans attendre l'expiration du jeton (7 jours).
//
// La clé de service MCP (x-mcp-key) reste autorisée : elle est déjà un secret
// serveur et les tools d'écriture en dépendent.
async function requireAdmin(req, res, next) {
  if (req.user?.service) return next();

  try {
    const user = await User.findById(req.user.id).select('role').lean();
    if (!user) {
      return res.status(401).json({ message: 'Compte introuvable' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({
        message: "Action réservée aux administrateurs du catalogue",
      });
    }
    req.user.role = user.role;
    return next();
  } catch (error) {
    console.error('requireAdmin:', error.message);
    return res.status(500).json({ message: 'Vérification du rôle impossible' });
  }
}

module.exports = requireAdmin;
