const { query } = require('../config/db');
const { paginate, paginationMeta } = require('../utils/helpers');

// ── Liste des notifications de l'utilisateur ──────────────────────────────
exports.getNotifications = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit || 20);
    const onlyUnread = req.query.unread === 'true';

    let where = 'WHERE user_id = $1';
    const values = [req.user.id];
    if (onlyUnread) where += ' AND is_read = false';

    const countRes = await query(`SELECT COUNT(*) FROM notifications ${where}`, values);
    const notifRes = await query(
      `SELECT * FROM notifications ${where}
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [...values, limit, offset]
    );

    const unreadCount = await query(
      'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false',
      [req.user.id]
    );

    res.json({
      success: true,
      data: notifRes.rows,
      unread_count: parseInt(unreadCount.rows[0].count),
      pagination: paginationMeta(parseInt(countRes.rows[0].count), page, limit),
    });
  } catch (err) {
    console.error('getNotifications error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Marquer une notification comme lue ────────────────────────────────────
exports.markAsRead = async (req, res) => {
  try {
    await query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ success: true, message: 'Notification lue.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Marquer toutes comme lues ─────────────────────────────────────────────
exports.markAllAsRead = async (req, res) => {
  try {
    await query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false',
      [req.user.id]
    );
    res.json({ success: true, message: 'Toutes les notifications marquées comme lues.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Nombre de non-lues (pour la pastille) ────────────────────────────────
exports.getUnreadCount = async (req, res) => {
  try {
    const result = await query(
      'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false',
      [req.user.id]
    );
    res.json({ success: true, data: { count: parseInt(result.rows[0].count) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Supprimer une notification ────────────────────────────────────────────
exports.deleteNotification = async (req, res) => {
  try {
    await query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ success: true, message: 'Notification supprimée.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Tout supprimer ────────────────────────────────────────────────────────
exports.clearAll = async (req, res) => {
  try {
    await query('DELETE FROM notifications WHERE user_id = $1', [req.user.id]);
    res.json({ success: true, message: 'Notifications supprimées.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};
