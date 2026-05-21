const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

// ── Vérifier le JWT ────────────────────────────────────────────────────────
const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Accès refusé. Token manquant.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await query(
      'SELECT id, full_name, email, role, is_active, is_suspended, suspended_until, avatar_url FROM users WHERE id = $1',
      [decoded.id]
    );

    if (!result.rows.length) {
      return res.status(401).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Compte désactivé. Contactez le support.' });
    }

    if (user.is_suspended) {
      const now = new Date();
      if (user.suspended_until && new Date(user.suspended_until) > now) {
        return res.status(403).json({
          success: false,
          message: `Compte suspendu jusqu'au ${new Date(user.suspended_until).toLocaleDateString('fr-FR')}.`,
        });
      } else if (!user.suspended_until) {
        return res.status(403).json({ success: false, message: 'Compte suspendu indéfiniment.' });
      }
      // Suspension expirée → lever automatiquement
      await query('UPDATE users SET is_suspended = false, suspended_until = NULL WHERE id = $1', [user.id]);
      user.is_suspended = false;
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expiré. Reconnectez-vous.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Token invalide.' });
    }
    console.error('Auth middleware error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Vérifier le rôle ───────────────────────────────────────────────────────
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès refusé. Rôle requis : ${roles.join(' ou ')}.`,
      });
    }
    next();
  };
};

// ── Vérifier la propriété d'une boutique ──────────────────────────────────
const ownsShop = async (req, res, next) => {
  try {
    const shopId = req.params.shopId || req.params.id;
    const result = await query('SELECT owner_id FROM shops WHERE id = $1', [shopId]);

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Boutique introuvable.' });
    }

    if (result.rows[0].owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Vous ne possédez pas cette boutique.' });
    }

    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Vérifier la propriété d'un produit ───────────────────────────────────
const ownsProduct = async (req, res, next) => {
  try {
    const productId = req.params.productId || req.params.id;
    const result = await query(
      'SELECT p.id, s.owner_id FROM products p JOIN shops s ON p.shop_id = s.id WHERE p.id = $1',
      [productId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Produit introuvable.' });
    }

    if (result.rows[0].owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Vous ne possédez pas ce produit.' });
    }

    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

module.exports = { protect, authorize, ownsShop, ownsProduct };
