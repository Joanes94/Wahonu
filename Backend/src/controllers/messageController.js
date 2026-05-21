const { createNotification, NOTIF_TEMPLATES } = require('../utils/notify');
let _io = null;
const setIo = (io) => { _io = io; };

const { query, getClient } = require('../config/db');
const { paginate, paginationMeta } = require('../utils/helpers');

// ── Obtenir ou créer une conversation ─────────────────────────────────────
exports.getOrCreateConversation = async (req, res) => {
  const { vendor_id, shop_id } = req.body;
  const currentUser = req.user;

  // Déterminer client_id et vendor_id selon le rôle
  // Le frontend envoie toujours vendor_id = l'ID du propriétaire de boutique
  // et l'utilisateur courant est le client (ou admin agissant comme client)
  let client_id, vendorId;
  if (currentUser.role === 'vendor') {
    // Un vendeur contacte un autre vendeur ou reçoit un contact :
    // ici "vendor_id" envoyé par le frontend = l'ID de l'autre personne (client)
    // On vérifie si l'autre est un vendeur ou client
    client_id = vendor_id;   // la personne contactée devient le "client" de la conv
    vendorId  = currentUser.id;
  } else {
    // client ou admin : vendor_id = le vendeur de la boutique
    client_id = currentUser.id;
    vendorId  = vendor_id;
  }

  if (!client_id || !vendorId) {
    return res.status(400).json({ success: false, message: 'client_id et vendor_id requis.' });
  }
  if (client_id === vendorId) {
    return res.status(400).json({ success: false, message: 'Impossible de se parler à soi-même.' });
  }

  try {
    // Vérifier que le vendor_id est bien un vendeur
    const vendorCheck = await query(
      `SELECT id, full_name, avatar_url FROM users WHERE id = $1 AND role IN ('vendor','admin')`,
      [vendorId]
    );
    if (!vendorCheck.rows.length) {
      return res.status(404).json({ success: false, message: 'Vendeur introuvable.' });
    }

    const clientCheck = await query(
      `SELECT id, full_name, avatar_url FROM users WHERE id = $1`,
      [client_id]
    );
    if (!clientCheck.rows.length) {
      return res.status(404).json({ success: false, message: 'Client introuvable.' });
    }

    // Chercher conversation existante
    let conv = await query(
      `SELECT c.*, 
              u_client.full_name as client_name, u_client.avatar_url as client_avatar,
              u_vendor.full_name as vendor_name, u_vendor.avatar_url as vendor_avatar,
              s.name as shop_name
       FROM conversations c
       JOIN users u_client ON c.client_id = u_client.id
       JOIN users u_vendor ON c.vendor_id = u_vendor.id
       LEFT JOIN shops s ON c.shop_id = s.id
       WHERE c.client_id = $1 AND c.vendor_id = $2`,
      [client_id, vendorId]
    );

    if (conv.rows.length) {
      return res.json({ success: true, data: conv.rows[0], created: false });
    }

    // Créer nouvelle conversation
    const newConv = await query(
      `INSERT INTO conversations (client_id, vendor_id, shop_id)
       VALUES ($1, $2, $3) RETURNING *`,
      [client_id, vendorId, shop_id || null]
    );

    const full = await query(
      `SELECT c.*,
              u_client.full_name as client_name, u_client.avatar_url as client_avatar,
              u_vendor.full_name as vendor_name, u_vendor.avatar_url as vendor_avatar,
              s.name as shop_name
       FROM conversations c
       JOIN users u_client ON c.client_id = u_client.id
       JOIN users u_vendor ON c.vendor_id = u_vendor.id
       LEFT JOIN shops s ON c.shop_id = s.id
       WHERE c.id = $1`,
      [newConv.rows[0].id]
    );

    res.status(201).json({ success: true, data: full.rows[0], created: true });
  } catch (err) {
    console.error('getOrCreateConversation error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Liste des conversations de l'utilisateur ──────────────────────────────
exports.getConversations = async (req, res) => {
  const userId = req.user.id;
  const role   = req.user.role;

  try {
    let whereClause;
    if (role === 'vendor') {
      whereClause = `WHERE c.vendor_id = '${userId}'`;
    } else {
      // client ou admin : voir ses deux côtés
      whereClause = `WHERE c.client_id = '${userId}' OR c.vendor_id = '${userId}'`;
    }

    const result = await query(
      `SELECT c.*,
              u_client.full_name as client_name, u_client.avatar_url as client_avatar,
              u_vendor.full_name as vendor_name, u_vendor.avatar_url as vendor_avatar,
              s.name as shop_name, s.logo_url as shop_logo
       FROM conversations c
       JOIN users u_client ON c.client_id = u_client.id
       JOIN users u_vendor ON c.vendor_id = u_vendor.id
       LEFT JOIN shops s ON c.shop_id = s.id
       ${whereClause}
       ORDER BY c.last_message_at DESC`
    );

    // Calculer les non-lus pour cet utilisateur
    const conversations = result.rows.map(conv => ({
      ...conv,
      unread_count: role === 'vendor' ? conv.vendor_unread : conv.client_unread,
    }));

    const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

    res.json({ success: true, data: conversations, total_unread: totalUnread });
  } catch (err) {
    console.error('getConversations error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Messages d'une conversation ───────────────────────────────────────────
exports.getMessages = async (req, res) => {
  const { conversationId } = req.params;
  const userId = req.user.id;
  const role   = req.user.role;

  try {
    // Vérifier accès
    const convCheck = await query(
      `SELECT * FROM conversations WHERE id = $1 AND (client_id = $2 OR vendor_id = $2)`,
      [conversationId, userId]
    );
    if (!convCheck.rows.length && role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }

    const { page, limit, offset } = paginate(req.query.page, req.query.limit || 50);

    const countRes = await query(
      `SELECT COUNT(*) FROM messages WHERE conversation_id = $1`,
      [conversationId]
    );

    const msgs = await query(
      `SELECT m.*, u.full_name as sender_name, u.avatar_url as sender_avatar
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC
       LIMIT $2 OFFSET $3`,
      [conversationId, limit, offset]
    );

    // Marquer comme lus
    const conv = convCheck.rows[0];
    if (conv) {
      if (role === 'client' && conv.client_id === userId) {
        await query(`UPDATE conversations SET client_unread = 0 WHERE id = $1`, [conversationId]);
        await query(`UPDATE messages SET is_read = true WHERE conversation_id = $1 AND sender_id != $2`, [conversationId, userId]);
      } else if (role === 'vendor' && conv.vendor_id === userId) {
        await query(`UPDATE conversations SET vendor_unread = 0 WHERE id = $1`, [conversationId]);
        await query(`UPDATE messages SET is_read = true WHERE conversation_id = $1 AND sender_id != $2`, [conversationId, userId]);
      }
    }

    res.json({
      success: true,
      data: msgs.rows,
      pagination: paginationMeta(parseInt(countRes.rows[0].count), page, limit),
    });
  } catch (err) {
    console.error('getMessages error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Envoyer un message (REST fallback) ────────────────────────────────────
exports.sendMessage = async (req, res) => {
  const { conversationId } = req.params;
  const { content, type = 'text' } = req.body;
  const userId = req.user.id;

  if (!content && !req.file) {
    return res.status(400).json({ success: false, message: 'Message vide.' });
  }

  try {
    const convCheck = await query(
      `SELECT * FROM conversations WHERE id = $1 AND (client_id = $2 OR vendor_id = $2)`,
      [conversationId, userId]
    );
    if (!convCheck.rows.length) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }

    const conv    = convCheck.rows[0];
    const imageUrl = req.file?.path || null;
    const msgType  = imageUrl ? 'image' : 'text';

    const msgRes = await query(
      `INSERT INTO messages (conversation_id, sender_id, content, type, image_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [conversationId, userId, content || null, msgType, imageUrl]
    );
    const msg = msgRes.rows[0];

    // Mettre à jour la conversation
    const isClient = conv.client_id === userId;
    const preview  = imageUrl ? '📷 Image' : (content?.substring(0, 60) || '');
    await query(
      `UPDATE conversations
       SET last_message_at = NOW(),
           last_message_preview = $1,
           ${isClient ? 'vendor_unread = vendor_unread + 1' : 'client_unread = client_unread + 1'}
       WHERE id = $2`,
      [preview, conversationId]
    );

    // Enrichir avec infos sender
    const full = await query(
      `SELECT m.*, u.full_name as sender_name, u.avatar_url as sender_avatar
       FROM messages m JOIN users u ON m.sender_id = u.id
       WHERE m.id = $1`,
      [msg.id]
    );

    // Notifier le destinataire
    const recipientId = isClient ? conv.vendor_id : conv.client_id;
    const senderRes = await require('../config/db').query('SELECT full_name FROM users WHERE id = $1', [userId]);
    const senderName = senderRes.rows[0]?.full_name || 'Quelqu\'un';
    await createNotification(_io, {
      user_id: recipientId,
      ...NOTIF_TEMPLATES.new_message(senderName, conversationId),
    }).catch(() => {});

    res.status(201).json({ success: true, data: full.rows[0] });
  } catch (err) {
    console.error('sendMessage error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── Total non-lus (pour pastille) ─────────────────────────────────────────
exports.getUnreadCount = async (req, res) => {
  const userId = req.user.id;
  const role   = req.user.role;
  try {
    let result;
    if (role === 'vendor') {
      result = await query(
        `SELECT COALESCE(SUM(vendor_unread), 0) as total FROM conversations WHERE vendor_id = $1`,
        [userId]
      );
    } else {
      result = await query(
        `SELECT COALESCE(SUM(client_unread), 0) as total FROM conversations WHERE client_id = $1`,
        [userId]
      );
    }
    res.json({ success: true, data: { total: parseInt(result.rows[0].total) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

module.exports = { ...exports, setIo };
