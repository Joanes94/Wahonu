const { createNotification, NotifTemplates } = require('../utils/notify');
let _io = null;
exports.setIO = (io) => { _io = io; };

const { query } = require('../config/db');
const { paginate, paginationMeta } = require('../utils/helpers');

// ── LISTE UTILISATEURS PAR RÔLE ───────────────────────────────────────────
exports.getUsers = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { role, search, status } = req.query;

    let whereClause = 'WHERE 1=1';
    const values = [];
    let idx = 1;

    if (role) { whereClause += ` AND role = $${idx++}`; values.push(role); }
    if (status === 'active') { whereClause += ` AND is_active = true AND is_suspended = false`; }
    if (status === 'inactive') { whereClause += ` AND is_active = false`; }
    if (status === 'suspended') { whereClause += ` AND is_suspended = true`; }
    if (search) {
      whereClause += ` AND (full_name ILIKE $${idx++} OR email ILIKE $${idx++})`;
      values.push(`%${search}%`, `%${search}%`);
      idx++;
    }

    const countResult = await query(`SELECT COUNT(*) FROM users ${whereClause}`, values);

    const result = await query(
      `SELECT id, full_name, gender, age, email, phone, role, avatar_url,
              is_active, is_suspended, suspended_until, suspension_reason, created_at
       FROM users ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    // Stats par rôle
    const stats = await query(`
      SELECT
        COUNT(*) FILTER (WHERE role = 'client') as clients,
        COUNT(*) FILTER (WHERE role = 'vendor') as vendors,
        COUNT(*) FILTER (WHERE role = 'admin') as admins,
        COUNT(*) FILTER (WHERE is_active = false) as inactive,
        COUNT(*) FILTER (WHERE is_suspended = true) as suspended
      FROM users
    `);

    res.json({
      success: true,
      data: result.rows,
      stats: stats.rows[0],
      pagination: paginationMeta(parseInt(countResult.rows[0].count), page, limit),
    });
  } catch (error) {
    console.error('Admin getUsers error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── UN UTILISATEUR ─────────────────────────────────────────────────────────
exports.getUser = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, full_name, gender, age, email, phone, role, avatar_url,
              is_active, is_suspended, suspended_until, suspension_reason, created_at
       FROM users WHERE id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    // Ses boutiques si vendeur
    const shops = await query(
      'SELECT id, name, slug, is_active, is_suspended, created_at FROM shops WHERE owner_id = $1',
      [req.params.id]
    );

    res.json({ success: true, data: { ...result.rows[0], shops: shops.rows } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── DÉSACTIVER/ACTIVER UN COMPTE ──────────────────────────────────────────
exports.toggleUserActive = async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Impossible de modifier votre propre compte.' });
    }

    const current = await query('SELECT is_active, role FROM users WHERE id = $1', [req.params.id]);
    if (!current.rows.length) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }
    if (current.rows[0].role === 'admin') {
      return res.status(403).json({ success: false, message: 'Impossible de modifier un autre admin.' });
    }

    const newState = !current.rows[0].is_active;
    await query('UPDATE users SET is_active = $1 WHERE id = $2', [newState, req.params.id]);

    res.json({
      success: true,
      message: `Compte ${newState ? 'activé' : 'désactivé'} avec succès.`,
      data: { is_active: newState },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── SUSPENDRE UN COMPTE ───────────────────────────────────────────────────
exports.suspendUser = async (req, res) => {
  const { reason, duration_days } = req.body;

  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Impossible de vous suspendre vous-même.' });
    }

    const current = await query('SELECT role FROM users WHERE id = $1', [req.params.id]);
    if (!current.rows.length) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }
    if (current.rows[0].role === 'admin') {
      return res.status(403).json({ success: false, message: 'Impossible de suspendre un admin.' });
    }

    const suspended_until = duration_days
      ? new Date(Date.now() + parseInt(duration_days) * 24 * 60 * 60 * 1000)
      : null;

    await query(
      'UPDATE users SET is_suspended = true, suspended_until = $1, suspension_reason = $2 WHERE id = $3',
      [suspended_until, reason || null, req.params.id]
    );

    const msg = duration_days
      ? `Compte suspendu pour ${duration_days} jours.`
      : 'Compte suspendu indéfiniment.';

    // 🔔 Notifier l'utilisateur
    createNotification(_io, {
      user_id: req.params.id,
      ...NotifTemplates.accountSuspended(reason, suspended_until),
    });

    res.json({ success: true, message: msg });

    // Notifier l'utilisateur suspendu
    await createNotification(_io, {
      user_id: req.params.id,
      ...NOTIF_TEMPLATES.account_suspended(reason, suspended_until),
    }).catch(() => {});
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── LEVER LA SUSPENSION ────────────────────────────────────────────────────
exports.unsuspendUser = async (req, res) => {
  try {
    await query(
      'UPDATE users SET is_suspended = false, suspended_until = NULL, suspension_reason = NULL WHERE id = $1',
      [req.params.id]
    );
    // 🔔 Notifier l'utilisateur
    createNotification(_io, {
      user_id: req.params.id,
      ...NotifTemplates.accountActivated(),
    });
    res.json({ success: true, message: 'Suspension levée.' });
    await createNotification(_io, {
      user_id: req.params.id,
      ...NOTIF_TEMPLATES.account_activated(),
    }).catch(() => {});
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── SUPPRIMER UN UTILISATEUR ──────────────────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Impossible de supprimer votre propre compte.' });
    }

    const result = await query('SELECT role FROM users WHERE id = $1', [req.params.id]);
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }
    if (result.rows[0].role === 'admin') {
      return res.status(403).json({ success: false, message: 'Impossible de supprimer un admin.' });
    }

    await query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Utilisateur supprimé définitivement.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── SUSPENDRE/ACTIVER UNE BOUTIQUE ────────────────────────────────────────
exports.toggleShop = async (req, res) => {
  const { action, reason } = req.body; // action: 'suspend' | 'activate' | 'deactivate'

  try {
    const shopCheck = await query('SELECT id FROM shops WHERE id = $1', [req.params.shopId]);
    if (!shopCheck.rows.length) {
      return res.status(404).json({ success: false, message: 'Boutique introuvable.' });
    }

    let updateQuery, message;

    if (action === 'suspend') {
      updateQuery = 'UPDATE shops SET is_suspended = true, suspension_reason = $1 WHERE id = $2';
      message = 'Boutique suspendue.';
      await query(updateQuery, [reason || null, req.params.shopId]);
      // 🔔 Notifier le propriétaire de la boutique
      const shopOwner = await query('SELECT owner_id, name FROM shops WHERE id = $1', [req.params.shopId]);
      if (shopOwner.rows.length) {
        createNotification(_io, {
          user_id: shopOwner.rows[0].owner_id,
          ...NotifTemplates.shopSuspended(shopOwner.rows[0].name, reason),
        });
      }
    } else if (action === 'activate') {
      await query('UPDATE shops SET is_active = true, is_suspended = false, suspension_reason = NULL WHERE id = $1', [req.params.shopId]);
      message = 'Boutique activée.';
    } else if (action === 'deactivate') {
      await query('UPDATE shops SET is_active = false WHERE id = $1', [req.params.shopId]);
      message = 'Boutique désactivée.';
    } else {
      return res.status(400).json({ success: false, message: 'Action invalide.' });
    }

    res.json({ success: true, message });

    // Notifier le proprio si suspension boutique
    if (action === 'suspend') {
      const shop = await require('../config/db').query('SELECT owner_id, name FROM shops WHERE id = $1', [req.params.shopId]);
      if (shop.rows.length) {
        await createNotification(_io, {
          user_id: shop.rows[0].owner_id,
          ...NOTIF_TEMPLATES.shop_suspended(shop.rows[0].name, reason),
        }).catch(() => {});
      }
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── DASHBOARD STATS ────────────────────────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
  try {
    const [users, shops, products] = await Promise.all([
      query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE role = 'client') as clients,
        COUNT(*) FILTER (WHERE role = 'vendor') as vendors,
        COUNT(*) FILTER (WHERE is_active = false) as inactive,
        COUNT(*) FILTER (WHERE is_suspended = true) as suspended,
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as new_this_week
        FROM users`),
      query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active,
        COUNT(*) FILTER (WHERE is_suspended = true) as suspended
        FROM shops`),
      query(`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active,
        COUNT(*) FILTER (WHERE stock = 0) as out_of_stock
        FROM products`),
    ]);

    res.json({
      success: true,
      data: {
        users: users.rows[0],
        shops: shops.rows[0],
        products: products.rows[0],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

module.exports = { ...exports, setIO: exports.setIO };
