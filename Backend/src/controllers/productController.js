const { validationResult } = require('express-validator');
const { query } = require('../config/db');
const { paginate, paginationMeta } = require('../utils/helpers');

// ── CRÉER UN PRODUIT ──────────────────────────────────────────────────────
exports.createProduct = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, description, price, stock, category, shop_id } = req.body;

  try {
    // Vérifier que la boutique appartient au vendeur
    const shopCheck = await query(
      'SELECT id FROM shops WHERE id = $1 AND owner_id = $2 AND is_active = true',
      [shop_id, req.user.id]
    );

    if (!shopCheck.rows.length) {
      return res.status(403).json({ success: false, message: 'Boutique introuvable ou accès refusé.' });
    }

    const image_url = req.file?.path || null;

    const result = await query(
      `INSERT INTO products (shop_id, name, description, price, stock, category, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [shop_id, name, description || null, parseFloat(price), parseInt(stock), category || null, image_url]
    );

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('CreateProduct error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── LISTE PRODUITS (public) ───────────────────────────────────────────────
exports.getProducts = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { category, search, shop_id, min_price, max_price, in_stock } = req.query;

    let whereClause = 'WHERE p.is_active = true';
    const values = [];
    let idx = 1;

    if (category) { whereClause += ` AND p.category = $${idx++}`; values.push(category); }
    if (shop_id) { whereClause += ` AND p.shop_id = $${idx++}`; values.push(shop_id); }
    if (min_price) { whereClause += ` AND p.price >= $${idx++}`; values.push(parseFloat(min_price)); }
    if (max_price) { whereClause += ` AND p.price <= $${idx++}`; values.push(parseFloat(max_price)); }
    if (in_stock === 'true') { whereClause += ` AND p.stock > 0`; }
    if (search) {
      whereClause += ` AND (p.name ILIKE $${idx++} OR p.description ILIKE $${idx++})`;
      values.push(`%${search}%`, `%${search}%`);
      idx++;
    }

    const countResult = await query(
      `SELECT COUNT(*) FROM products p ${whereClause}`,
      values
    );

    const result = await query(
      `SELECT p.*, s.name as shop_name, s.slug as shop_slug, s.logo_url as shop_logo
       FROM products p
       JOIN shops s ON p.shop_id = s.id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: paginationMeta(parseInt(countResult.rows[0].count), page, limit),
    });
  } catch (error) {
    console.error('GetProducts error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── UN PRODUIT (public) ───────────────────────────────────────────────────
exports.getProduct = async (req, res) => {
  try {
    const result = await query(
      `SELECT p.*, s.name as shop_name, s.slug as shop_slug, s.logo_url as shop_logo,
              s.owner_id as vendor_id,
              u.full_name as vendor_name
       FROM products p
       JOIN shops s ON p.shop_id = s.id
       JOIN users u ON s.owner_id = u.id
       WHERE p.id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Produit introuvable.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── PRODUITS D'UNE BOUTIQUE (public) ─────────────────────────────────────
exports.getShopProducts = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);

    const countResult = await query(
      'SELECT COUNT(*) FROM products WHERE shop_id = $1 AND is_active = true',
      [req.params.shopId]
    );

    const result = await query(
      `SELECT * FROM products
       WHERE shop_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.params.shopId, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: paginationMeta(parseInt(countResult.rows[0].count), page, limit),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── MES PRODUITS (vendeur) ────────────────────────────────────────────────
exports.getMyProducts = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { shop_id } = req.query;

    let whereClause = `WHERE s.owner_id = $1`;
    const values = [req.user.id];
    let idx = 2;

    if (shop_id) { whereClause += ` AND p.shop_id = $${idx++}`; values.push(shop_id); }

    const countResult = await query(
      `SELECT COUNT(*) FROM products p JOIN shops s ON p.shop_id = s.id ${whereClause}`,
      values
    );

    const result = await query(
      `SELECT p.*, s.name as shop_name FROM products p
       JOIN shops s ON p.shop_id = s.id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: paginationMeta(parseInt(countResult.rows[0].count), page, limit),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── METTRE À JOUR UN PRODUIT ──────────────────────────────────────────────
exports.updateProduct = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, description, price, stock, category, is_active } = req.body;

  try {
    const fields = [];
    const values = [];
    let idx = 1;

    if (name) { fields.push(`name = $${idx++}`); values.push(name); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
    if (price !== undefined) { fields.push(`price = $${idx++}`); values.push(parseFloat(price)); }
    if (stock !== undefined) { fields.push(`stock = $${idx++}`); values.push(parseInt(stock)); }
    if (category !== undefined) { fields.push(`category = $${idx++}`); values.push(category); }
    if (is_active !== undefined) { fields.push(`is_active = $${idx++}`); values.push(is_active); }
    if (req.file) { fields.push(`image_url = $${idx++}`); values.push(req.file.path); }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: 'Aucune donnée à mettre à jour.' });
    }

    values.push(req.params.id);
    const result = await query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    res.json({ success: true, message: 'Produit mis à jour.', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── SUPPRIMER UN PRODUIT ──────────────────────────────────────────────────
exports.deleteProduct = async (req, res) => {
  try {
    await query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Produit supprimé.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};