require('dotenv').config();
const { query, getClient } = require('../config/db');
const { paginate, paginationMeta } = require('../utils/helpers');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');
const { createNotification, NOTIF_TEMPLATES } = require('../utils/notify');

let _io = null;
const setIo = (io) => { _io = io; };

const generateRef = () => {
  const ts  = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `WH-${ts}-${rnd}`;
};

const generateTxRef = (method) => {
  const prefixes = { moov_money:'MOOV', mtn_momo:'MTN', celtiis_cash:'CELT', carte_bancaire:'CARD', especes:'CASH' };
  return `${prefixes[method]||'TXN'}-${Math.floor(Math.random()*9000000000+1000000000)}`;
};

const simulatePayment = (method) => new Promise(resolve =>
  setTimeout(() => resolve(true), { moov_money:1500, mtn_momo:1500, celtiis_cash:1500, carte_bancaire:2000, especes:500 }[method]||1000)
);

// ── Valider le panier ─────────────────────────────────────────────────────
exports.validateCart = async (req, res) => {
  const { items } = req.body;
  if (!items?.length) return res.status(400).json({ success:false, message:'Panier vide.' });
  try {
    const results = [];
    for (const item of items) {
      const r = await query(
        `SELECT p.id, p.name, p.price, p.stock, p.is_active,
                s.name as shop_name, s.id as shop_id, s.is_active as shop_active, s.is_suspended
         FROM products p JOIN shops s ON p.shop_id = s.id WHERE p.id = $1`,
        [item.product_id]
      );
      if (!r.rows.length) { results.push({ product_id:item.product_id, valid:false, reason:'Produit introuvable.' }); continue; }
      const p = r.rows[0];
      if (!p.is_active) { results.push({ ...p, valid:false, reason:'Produit non disponible.' }); continue; }
      if (!p.shop_active || p.is_suspended) { results.push({ ...p, valid:false, reason:'Boutique indisponible.' }); continue; }
      if (p.stock < item.quantity) { results.push({ ...p, valid:false, reason:`Stock insuffisant (${p.stock} dispo).`, available_stock:p.stock }); continue; }
      results.push({ ...p, quantity:item.quantity, subtotal:p.price*item.quantity, valid:true });
    }
    const total = results.filter(r=>r.valid).reduce((acc,r)=>acc+r.subtotal,0);
    res.json({ success:true, data:{ items:results, total, allValid:results.every(r=>r.valid) } });
  } catch(err) { res.status(500).json({ success:false, message:'Erreur serveur.' }); }
};

// ── Créer une commande ─────────────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  const { items, shop_id, payment_method, payment_phone, payment_pin,
          delivery_address, delivery_city, delivery_phone, notes,
          card_number, card_expiry, card_cvv, card_holder } = req.body;

  if (!items?.length)  return res.status(400).json({ success:false, message:'Panier vide.' });
  if (!payment_method) return res.status(400).json({ success:false, message:'Méthode de paiement requise.' });
  if (!shop_id)        return res.status(400).json({ success:false, message:'Boutique requise.' });

  const mobileMethods = ['moov_money','mtn_momo','celtiis_cash'];
  if (mobileMethods.includes(payment_method)) {
    if (!payment_phone) return res.status(400).json({ success:false, message:'Numéro requis.' });
    if (!payment_pin || payment_pin.length < 4) return res.status(400).json({ success:false, message:'PIN invalide.' });
  }
  if (payment_method === 'carte_bancaire' && (!card_number||!card_expiry||!card_cvv||!card_holder))
    return res.status(400).json({ success:false, message:'Informations carte incomplètes.' });

  const client = await getClient();
  try {
    await client.query('BEGIN');
    let total = 0;
    const validatedItems = [];

    for (const item of items) {
      const r = await client.query(
        `SELECT p.id, p.name, p.price, p.stock, p.shop_id, s.owner_id
         FROM products p JOIN shops s ON p.shop_id = s.id
         WHERE p.id = $1 AND p.is_active = true FOR UPDATE`,
        [item.product_id]
      );
      if (!r.rows.length) throw new Error(`Produit introuvable : ${item.product_id}`);
      const p = r.rows[0];
      if (p.shop_id !== shop_id) throw new Error('Tous les produits doivent appartenir à la même boutique.');
      if (p.stock < item.quantity) throw new Error(`Stock insuffisant pour "${p.name}" (${p.stock} restants).`);
      const subtotal = parseFloat(p.price) * item.quantity;
      total += subtotal;
      validatedItems.push({ ...p, quantity:item.quantity, unit_price:p.price, subtotal });
    }

    await simulatePayment(payment_method);

    const pinHash = payment_pin ? await bcrypt.hash(payment_pin, 10) : null;
    const txRef   = generateTxRef(payment_method);
    const orderRef = generateRef();

    const shopInfo = await client.query('SELECT owner_id FROM shops WHERE id = $1', [shop_id]);
    const vendorId = shopInfo.rows[0]?.owner_id;

    const orderRes = await client.query(
      `INSERT INTO orders
         (reference, client_id, shop_id, status, total,
          delivery_address, delivery_city, delivery_phone, notes,
          payment_method, payment_status, payment_phone, payment_pin_hash, transaction_ref, paid_at)
       VALUES ($1,$2,$3,'pending',$4,$5,$6,$7,$8,$9,'paid',$10,$11,$12,NOW()) RETURNING *`,
      [orderRef, req.user.id, shop_id, total,
       delivery_address||null, delivery_city||null, delivery_phone||null, notes||null,
       payment_method, mobileMethods.includes(payment_method)?payment_phone:null, pinHash, txRef]
    );
    const order = orderRes.rows[0];

    for (const item of validatedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES ($1,$2,$3,$4,$5)`,
        [order.id, item.id, item.quantity, item.unit_price, item.subtotal]
      );
      await client.query(
        `UPDATE products SET stock = stock - $1, total_sold = total_sold + $1 WHERE id = $2`,
        [item.quantity, item.id]
      );
    }
    await client.query(`UPDATE shops SET total_sales = total_sales + $1 WHERE id = $2`, [validatedItems.length, shop_id]);
    await client.query('COMMIT');

    // ── Notifications ──────────────────────────────────────────────────────
    // Notifier le vendeur
    if (vendorId) {
      await createNotification(_io, { user_id: vendorId, ...NOTIF_TEMPLATES.new_order(order) });
    }

    const fullOrder = await query(
      `SELECT o.*, s.name as shop_name FROM orders o JOIN shops s ON o.shop_id = s.id WHERE o.id = $1`,
      [order.id]
    );
    const orderItems = await query(
      `SELECT oi.*, p.name as product_name, p.image_url FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1`,
      [order.id]
    );

    res.status(201).json({
      success: true,
      message: 'Commande créée et paiement confirmé !',
      data: { ...fullOrder.rows[0], items: orderItems.rows },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('CreateOrder error:', err);
    res.status(400).json({ success:false, message:err.message||'Erreur lors de la commande.' });
  } finally { client.release(); }
};

// ── Mes commandes (client) ─────────────────────────────────────────────────
exports.getMyOrders = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { status } = req.query;
    let where = 'WHERE o.client_id = $1';
    const values = [req.user.id];
    if (status) { where += ` AND o.status = $2`; values.push(status); }
    const countRes = await query(`SELECT COUNT(*) FROM orders o ${where}`, values);
    const ordersRes = await query(
      `SELECT o.*, s.name as shop_name, s.logo_url as shop_logo
       FROM orders o JOIN shops s ON o.shop_id = s.id
       ${where} ORDER BY o.created_at DESC LIMIT $${values.length+1} OFFSET $${values.length+2}`,
      [...values, limit, offset]
    );
    const orders = await Promise.all(ordersRes.rows.map(async (order) => {
      const items = await query(
        `SELECT oi.*, p.name as product_name, p.image_url FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1`,
        [order.id]
      );
      return { ...order, items: items.rows };
    }));
    res.json({ success:true, data:orders, pagination:paginationMeta(parseInt(countRes.rows[0].count), page, limit) });
  } catch(err) { res.status(500).json({ success:false, message:'Erreur serveur.' }); }
};

// ── Commandes reçues (vendeur) ─────────────────────────────────────────────
exports.getShopOrders = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { status, shop_id } = req.query;
    let shopWhere = 'AND s.owner_id = $1';
    const values = [req.user.id];
    let idx = 2;
    if (shop_id) { shopWhere += ` AND o.shop_id = $${idx++}`; values.push(shop_id); }
    if (status)  { shopWhere += ` AND o.status = $${idx++}`;  values.push(status);  }
    const countRes = await query(
      `SELECT COUNT(*) FROM orders o JOIN shops s ON o.shop_id = s.id WHERE 1=1 ${shopWhere}`, values
    );
    const ordersRes = await query(
      `SELECT o.*, s.name as shop_name, u.full_name as client_name, u.phone as client_phone
       FROM orders o JOIN shops s ON o.shop_id = s.id JOIN users u ON o.client_id = u.id
       WHERE 1=1 ${shopWhere} ORDER BY o.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );
    const orders = await Promise.all(ordersRes.rows.map(async (order) => {
      const items = await query(
        `SELECT oi.*, p.name as product_name, p.image_url FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1`,
        [order.id]
      );
      return { ...order, items: items.rows };
    }));
    res.json({ success:true, data:orders, pagination:paginationMeta(parseInt(countRes.rows[0].count), page, limit) });
  } catch(err) { res.status(500).json({ success:false, message:'Erreur serveur.' }); }
};

// ── Détail commande ────────────────────────────────────────────────────────
exports.getOrder = async (req, res) => {
  try {
    const r = await query(
      `SELECT o.*, s.name as shop_name, s.logo_url as shop_logo, u.full_name as client_name, u.phone as client_phone
       FROM orders o JOIN shops s ON o.shop_id = s.id JOIN users u ON o.client_id = u.id
       WHERE o.id = $1 AND (o.client_id = $2 OR s.owner_id = $2 OR $3 = 'admin')`,
      [req.params.id, req.user.id, req.user.role]
    );
    if (!r.rows.length) return res.status(404).json({ success:false, message:'Commande introuvable.' });
    const items = await query(
      `SELECT oi.*, p.name as product_name, p.image_url FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = $1`,
      [req.params.id]
    );
    const order = r.rows[0];
    if (req.user.role !== 'admin') delete order.payment_pin_hash;
    res.json({ success:true, data:{ ...order, items:items.rows } });
  } catch(err) { res.status(500).json({ success:false, message:'Erreur serveur.' }); }
};

// ── Mettre à jour le statut + notifications ────────────────────────────────
exports.updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const allowed = ['confirmed','shipped','delivered','cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ success:false, message:'Statut invalide.' });

  try {
    const r = await query(
      `SELECT o.*, s.owner_id FROM orders o JOIN shops s ON o.shop_id = s.id WHERE o.id = $1`,
      [req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ success:false, message:'Commande introuvable.' });
    const order = r.rows[0];

    if (order.owner_id !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ success:false, message:'Accès refusé.' });

    const transitions = {
      pending:['confirmed','cancelled'], confirmed:['shipped','cancelled'],
      shipped:['delivered'], delivered:[], cancelled:[],
    };
    if (!transitions[order.status]?.includes(status))
      return res.status(400).json({ success:false, message:`Transition invalide : ${order.status} → ${status}` });

    if (status === 'cancelled') {
      const items = await query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [req.params.id]);
      for (const item of items.rows) {
        await query('UPDATE products SET stock = stock + $1, total_sold = GREATEST(0, total_sold - $1) WHERE id = $2',
          [item.quantity, item.product_id]);
      }
    }

    const updated = await query(`UPDATE orders SET status = $1 WHERE id = $2 RETURNING *`, [status, req.params.id]);

    // ── Notifications selon le nouveau statut ──────────────────────────────
    const templateMap = {
      confirmed: NOTIF_TEMPLATES.order_confirmed,
      shipped:   NOTIF_TEMPLATES.order_shipped,
      delivered: NOTIF_TEMPLATES.order_delivered,
      cancelled: (o) => NOTIF_TEMPLATES.order_cancelled(o, false),
    };
    if (templateMap[status]) {
      // Notifier le client
      await createNotification(_io, { user_id: order.client_id, ...templateMap[status](order) });
    }
    if (status === 'cancelled') {
      // Notifier aussi le vendeur si c'est le client qui annule
      if (req.user.id === order.client_id) {
        await createNotification(_io, { user_id: order.owner_id, ...NOTIF_TEMPLATES.order_cancelled(order, true) });
      }
    }

    res.json({ success:true, message:`Commande ${status}.`, data:updated.rows[0] });
  } catch(err) {
    console.error('UpdateOrderStatus error:', err);
    res.status(500).json({ success:false, message:'Erreur serveur.' });
  }
};

// ── Admin : toutes les commandes ───────────────────────────────────────────
exports.getAllOrders = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query.page, req.query.limit);
    const { status, payment_method } = req.query;
    let where = 'WHERE 1=1';
    const values = [];
    let idx = 1;
    if (status)         { where += ` AND o.status = $${idx++}`;           values.push(status); }
    if (payment_method) { where += ` AND o.payment_method = $${idx++}`;   values.push(payment_method); }
    const countRes = await query(`SELECT COUNT(*) FROM orders o ${where}`, values);
    const statsRes = await query(`
      SELECT COUNT(*) as total, SUM(total) as revenue,
             COUNT(*) FILTER (WHERE payment_method='moov_money')    as moov,
             COUNT(*) FILTER (WHERE payment_method='mtn_momo')      as mtn,
             COUNT(*) FILTER (WHERE payment_method='celtiis_cash')  as celtiis,
             COUNT(*) FILTER (WHERE payment_method='carte_bancaire')as carte,
             COUNT(*) FILTER (WHERE payment_method='especes')       as especes
      FROM orders`);
    const ordersRes = await query(
      `SELECT o.*, s.name as shop_name, u.full_name as client_name
       FROM orders o JOIN shops s ON o.shop_id = s.id JOIN users u ON o.client_id = u.id
       ${where} ORDER BY o.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );
    res.json({ success:true, data:ordersRes.rows, stats:statsRes.rows[0], pagination:paginationMeta(parseInt(countRes.rows[0].count), page, limit) });
  } catch(err) { res.status(500).json({ success:false, message:'Erreur serveur.' }); }
};

module.exports = { ...exports, setIo };
