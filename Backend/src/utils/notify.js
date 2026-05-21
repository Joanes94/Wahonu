const { query } = require('../config/db');

// ── Créer une notification en base + l'émettre via Socket ─────────────────
const createNotification = async (io, { user_id, type, title, body, link, metadata = {} }) => {
  try {
    const result = await query(
      `INSERT INTO notifications (user_id, type, title, body, link, metadata)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [user_id, type, title, body || null, link || null, JSON.stringify(metadata)]
    );
    const notif = result.rows[0];

    // Diffuser en temps réel si Socket.IO dispo
    if (io) {
      io.to(`user:${user_id}`).emit('notification:new', notif);
    }

    return notif;
  } catch (err) {
    console.error('createNotification error:', err.message);
    return null;
  }
};

// ── Templates de notifications ─────────────────────────────────────────────
const NOTIF_TEMPLATES = {
  new_order: (order) => ({
    type: 'new_order',
    title: '🛒 Nouvelle commande !',
    body: `Commande #${order.reference} — ${Number(order.total).toLocaleString('fr-FR')} FCFA`,
    link: '/vendor/orders',
    metadata: { order_id: order.id, reference: order.reference, total: order.total },
  }),

  order_confirmed: (order) => ({
    type: 'order_confirmed',
    title: '✅ Commande confirmée',
    body: `Votre commande #${order.reference} a été confirmée par le vendeur.`,
    link: '/orders',
    metadata: { order_id: order.id, reference: order.reference },
  }),

  order_shipped: (order) => ({
    type: 'order_shipped',
    title: '🚚 Commande expédiée !',
    body: `Votre commande #${order.reference} est en route.`,
    link: '/orders',
    metadata: { order_id: order.id, reference: order.reference },
  }),

  order_delivered: (order) => ({
    type: 'order_delivered',
    title: '📦 Commande livrée !',
    body: `Votre commande #${order.reference} a été livrée. Merci pour votre achat !`,
    link: '/orders',
    metadata: { order_id: order.id, reference: order.reference },
  }),

  order_cancelled: (order, isVendor = false) => ({
    type: 'order_cancelled',
    title: '❌ Commande annulée',
    body: isVendor
      ? `La commande #${order.reference} a été annulée.`
      : `Votre commande #${order.reference} a été annulée.`,
    link: isVendor ? '/vendor/orders' : '/orders',
    metadata: { order_id: order.id, reference: order.reference },
  }),

  new_message: (sender_name, conversationId) => ({
    type: 'new_message',
    title: '💬 Nouveau message',
    body: `${sender_name} vous a envoyé un message.`,
    link: `/messages?conv=${conversationId}`,
    metadata: { conversation_id: conversationId, sender_name },
  }),

  account_suspended: (reason, until) => ({
    type: 'account_suspended',
    title: '⚠️ Compte suspendu',
    body: reason
      ? `Votre compte a été suspendu : ${reason}`
      : 'Votre compte a été suspendu par un administrateur.',
    link: null,
    metadata: { reason, suspended_until: until },
  }),

  account_activated: () => ({
    type: 'account_activated',
    title: '✅ Compte réactivé',
    body: 'Votre compte a été réactivé. Bienvenue de retour !',
    link: '/',
    metadata: {},
  }),

  shop_suspended: (shopName, reason) => ({
    type: 'shop_suspended',
    title: '⚠️ Boutique suspendue',
    body: `Votre boutique "${shopName}" a été suspendue${reason ? ` : ${reason}` : ''}.`,
    link: '/vendor/shops',
    metadata: { shop_name: shopName, reason },
  }),
};

module.exports = { createNotification, NOTIF_TEMPLATES };
