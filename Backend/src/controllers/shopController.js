const { validationResult } = require('express-validator');
const { query } = require('../config/db');
const { generateSlug, paginate, paginationMeta } = require('../utils/helpers');

// ── CRÉER UNE BOUTIQUE ────────────────────────────────────────────────────
exports.createShop = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    // Vérifier limite de 3 boutiques par vendeur
    const countResult = await query(
      'SELECT COUNT(*) FROM shops WHERE owner_id = $1',
      [req.user.id]
    );

    if (parseInt(countResult.rows[0].count) >= 3) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez atteint la limite de 3 boutiques.',
      });
    }

    const { name, description, location, category } = req.body;
    const slug = generateSlug(name);

    const result = await query(
      `INSERT INTO shops (owner_id, name, slug, description, location, category)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, name, slug, description || null, location || null, category || null]
    );

    res.status(201).json({
      success: true,
      message: 'Boutique créée avec succès.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('CreateShop error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── LISTER TOUTES LES BOUTIQUES (public) ─────────────────────────────────
exports.getShops = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { category, search } = req.query;

    let whereClause = 'WHERE s.is_active = true AND s.is_suspended = false';
    const values = [];
    let idx = 1;

    if (category) {
      whereClause += ` AND s.category = $${idx++}`;
      values.push(category);
    }
    if (search) {
      whereClause += ` AND (s.name ILIKE $${idx++} OR s.description ILIKE $${idx++})`;
      values.push(`%${search}%`, `%${search}%`);
      idx++;
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM shops s ${whereClause}`,
      values
    );

    const result = await query(
      `SELECT s.*, u.full_name as owner_name, u.avatar_url as owner_avatar,
              (SELECT COUNT(*) FROM products WHERE shop_id = s.id AND is_active = true) as product_count
       FROM shops s
       JOIN users u ON s.owner_id = u.id
       ${whereClause}
       ORDER BY s.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: paginationMeta(parseInt(countResult.rows[0].count), page, limit),
    });
  } catch (error) {
    console.error('GetShops error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── UNE BOUTIQUE (public) ─────────────────────────────────────────────────
exports.getShop = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

    const result = await query(
      `SELECT s.*, u.full_name as owner_name, u.avatar_url as owner_avatar, u.phone as owner_phone
       FROM shops s
       JOIN users u ON s.owner_id = u.id
       WHERE ${isUUID ? 's.id = $1' : 's.slug = $1'}`,
      [idOrSlug]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Boutique introuvable.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── BOUTIQUES DU VENDEUR CONNECTÉ ─────────────────────────────────────────
exports.getMyShops = async (req, res) => {
  try {
    const result = await query(
      `SELECT s.*,
              (SELECT COUNT(*) FROM products WHERE shop_id = s.id) as product_count,
              (SELECT COUNT(*) FROM products WHERE shop_id = s.id AND is_active = true) as active_products
       FROM shops s
       WHERE s.owner_id = $1
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── METTRE À JOUR UNE BOUTIQUE ────────────────────────────────────────────
exports.updateShop = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const shopId = req.params.id;
  const { name, description, location, category } = req.body;

  try {
    const fields = [];
    const values = [];
    let idx = 1;

    if (name) { fields.push(`name = $${idx++}`); values.push(name); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
    if (location !== undefined) { fields.push(`location = $${idx++}`); values.push(location); }
    if (category !== undefined) { fields.push(`category = $${idx++}`); values.push(category); }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: 'Aucune donnée à mettre à jour.' });
    }

    values.push(shopId);
    const result = await query(
      `UPDATE shops SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    res.json({ success: true, message: 'Boutique mise à jour.', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── UPLOAD LOGO ───────────────────────────────────────────────────────────
exports.updateShopLogo = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Aucun fichier uploadé.' });
  }

  try {
    const result = await query(
      'UPDATE shops SET logo_url = $1 WHERE id = $2 RETURNING *',
      [req.file.path, req.params.id]
    );

    res.json({ success: true, message: 'Logo mis à jour.', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── UPLOAD BANNIÈRE ───────────────────────────────────────────────────────
exports.updateShopBanner = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Aucun fichier uploadé.' });
  }

  try {
    const result = await query(
      'UPDATE shops SET banner_url = $1 WHERE id = $2 RETURNING *',
      [req.file.path, req.params.id]
    );

    res.json({ success: true, message: 'Bannière mise à jour.', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── SUPPRIMER UNE BOUTIQUE ────────────────────────────────────────────────
exports.deleteShop = async (req, res) => {
  try {
    await query('DELETE FROM shops WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Boutique supprimée.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── PRODUITS D'UNE BOUTIQUE (public via shops routes) ────────────────────
exports.getShopProducts = async (req, res) => {
  const { shopId } = req.params;
  try {
    const { paginate, paginationMeta } = require('../utils/helpers');
    const { limit, offset, page } = paginate(req.query.page, req.query.limit);
    const countResult = await query('SELECT COUNT(*) FROM products WHERE shop_id = $1 AND is_active = true', [shopId]);
    const result = await query(
      'SELECT * FROM products WHERE shop_id = $1 AND is_active = true ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      [shopId, limit, offset]
    );
    res.json({ success: true, data: result.rows, pagination: paginationMeta(parseInt(countResult.rows[0].count), page, limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};
