const jwt = require('jsonwebtoken');
const { query } = require('./db');

const onlineUsers = new Map(); // userId → socketId

const initSocket = (io) => {

  // ── Authentification Socket ──────────────────────────────────────────────
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Token manquant.'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const result  = await query('SELECT id, full_name, role, avatar_url FROM users WHERE id = $1 AND is_active = true', [decoded.id]);
      if (!result.rows.length) return next(new Error('Utilisateur introuvable.'));
      socket.user = result.rows[0];
      next();
    } catch (err) {
      next(new Error('Token invalide.'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    onlineUsers.set(userId, socket.id);
    console.log(`🟢 Connecté: ${socket.user.full_name} (${socket.user.role})`);

    // Rejoindre sa salle personnelle
    socket.join(`user:${userId}`);

    // Broadcast statut en ligne
    io.emit('user:online', { userId });

    // ── Rejoindre une conversation ────────────────────────────────────────
    socket.on('conversation:join', async ({ conversationId }) => {
      try {
        const check = await query(
          `SELECT id FROM conversations WHERE id = $1 AND (client_id = $2 OR vendor_id = $2)`,
          [conversationId, userId]
        );
        if (!check.rows.length) return;
        socket.join(`conv:${conversationId}`);
        socket.emit('conversation:joined', { conversationId });
      } catch (err) {
        console.error('conversation:join error:', err);
      }
    });

    // ── Quitter une conversation ──────────────────────────────────────────
    socket.on('conversation:leave', ({ conversationId }) => {
      socket.leave(`conv:${conversationId}`);
    });

    // ── Envoyer un message ────────────────────────────────────────────────
    socket.on('message:send', async ({ conversationId, content, type = 'text' }) => {
      if (!content?.trim()) return;
      try {
        // Vérifier accès conversation
        const convRes = await query(
          `SELECT * FROM conversations WHERE id = $1 AND (client_id = $2 OR vendor_id = $2)`,
          [conversationId, userId]
        );
        if (!convRes.rows.length) return;
        const conv = convRes.rows[0];

        // Insérer le message
        const msgRes = await query(
          `INSERT INTO messages (conversation_id, sender_id, content, type)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [conversationId, userId, content.trim(), type]
        );
        const msg = msgRes.rows[0];

        // Enrichir
        const full = await query(
          `SELECT m.*, u.full_name as sender_name, u.avatar_url as sender_avatar
           FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = $1`,
          [msg.id]
        );
        const fullMsg = full.rows[0];

        // Mettre à jour la conversation
        const isClient = conv.client_id === userId;
        const preview  = content.substring(0, 60);
        await query(
          `UPDATE conversations
           SET last_message_at = NOW(), last_message_preview = $1,
               ${isClient ? 'vendor_unread = vendor_unread + 1' : 'client_unread = client_unread + 1'}
           WHERE id = $2`,
          [preview, conversationId]
        );

        // Diffuser à tous dans la conversation
        io.to(`conv:${conversationId}`).emit('message:new', fullMsg);

        // Notifier le destinataire (même s'il n'est pas dans la salle)
        const recipientId = isClient ? conv.vendor_id : conv.client_id;
        io.to(`user:${recipientId}`).emit('notification:message', {
          conversationId,
          message: fullMsg,
          sender: { id: userId, name: socket.user.full_name },
        });

      } catch (err) {
        console.error('message:send error:', err);
        socket.emit('error', { message: 'Erreur envoi message.' });
      }
    });

    // ── Typing indicators ─────────────────────────────────────────────────
    socket.on('typing:start', ({ conversationId }) => {
      socket.to(`conv:${conversationId}`).emit('typing:start', {
        userId,
        name: socket.user.full_name,
        conversationId,
      });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      socket.to(`conv:${conversationId}`).emit('typing:stop', {
        userId,
        conversationId,
      });
    });

    // ── Marquer comme lu ──────────────────────────────────────────────────
    socket.on('messages:read', async ({ conversationId }) => {
      try {
        const convRes = await query(
          `SELECT * FROM conversations WHERE id = $1 AND (client_id = $2 OR vendor_id = $2)`,
          [conversationId, userId]
        );
        if (!convRes.rows.length) return;
        const conv    = convRes.rows[0];
        const isClient = conv.client_id === userId;

        await query(
          `UPDATE conversations SET ${isClient ? 'client_unread = 0' : 'vendor_unread = 0'} WHERE id = $1`,
          [conversationId]
        );
        await query(
          `UPDATE messages SET is_read = true WHERE conversation_id = $1 AND sender_id != $2`,
          [conversationId, userId]
        );

        // Notifier l'autre que ses messages sont lus
        const recipientId = isClient ? conv.vendor_id : conv.client_id;
        io.to(`user:${recipientId}`).emit('messages:read', { conversationId, readBy: userId });

      } catch (err) {
        console.error('messages:read error:', err);
      }
    });

    // ── Déconnexion ───────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('user:offline', { userId });
      console.log(`🔴 Déconnecté: ${socket.user.full_name}`);
    });
  });
};

const isOnline = (userId) => onlineUsers.has(userId);

module.exports = { initSocket, isOnline };
