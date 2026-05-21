const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const { query } = require('../config/db');
const { generateTokens, generateResetToken, sanitizeUser } = require('../utils/helpers');
const { sendMail, emailTemplates } = require('../config/mailer');

// ── REGISTER ──────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { full_name, gender, age, email, password, phone, role = 'client' } = req.body;

  try {
    // Vérifier email existant
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await query(
      `INSERT INTO users (full_name, gender, age, email, password, phone, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, full_name, gender, age, email, phone, role, avatar_url, created_at`,
      [full_name, gender, parseInt(age), email, hashedPassword, phone || null, role]
    );

    const user = result.rows[0];
    const { accessToken, refreshToken } = generateTokens(user.id);

    // Sauvegarder refresh token
    const refreshExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, refreshToken, refreshExpiry]
    );

    // Email de bienvenue (non bloquant)
    sendMail({
      to: email,
      subject: 'Bienvenue sur Wahonù 🎉',
      html: emailTemplates.welcome(full_name, role),
    }).catch(console.error);

    res.status(201).json({
      success: true,
      message: 'Compte créé avec succès. Bienvenue sur Wahonù !',
      data: { user, accessToken, refreshToken },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de l\'inscription.' });
  }
};

// ── LOGIN ─────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (!result.rows.length) {
      return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Compte désactivé. Contactez le support.' });
    }

    if (user.is_suspended) {
      const msg = user.suspended_until
        ? `Compte suspendu jusqu'au ${new Date(user.suspended_until).toLocaleDateString('fr-FR')}.`
        : 'Compte suspendu.';
      return res.status(403).json({ success: false, message: msg });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
    }

    const { accessToken, refreshToken } = generateTokens(user.id);

    // Nettoyer anciens refresh tokens + sauvegarder nouveau
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [user.id]);
    const refreshExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, refreshToken, refreshExpiry]
    );

    res.json({
      success: true,
      message: 'Connexion réussie.',
      data: { user: sanitizeUser(user), accessToken, refreshToken },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── LOGOUT ────────────────────────────────────────────────────────────────
exports.logout = async (req, res) => {
  try {
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [req.user.id]);
    res.json({ success: true, message: 'Déconnexion réussie.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── REFRESH TOKEN ─────────────────────────────────────────────────────────
exports.refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ success: false, message: 'Refresh token manquant.' });
  }

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const tokenResult = await query(
      'SELECT * FROM refresh_tokens WHERE user_id = $1 AND token = $2 AND expires_at > NOW()',
      [decoded.id, refreshToken]
    );

    if (!tokenResult.rows.length) {
      return res.status(401).json({ success: false, message: 'Refresh token invalide ou expiré.' });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.id);

    // Rotation du refresh token
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [decoded.id]);
    const refreshExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [decoded.id, newRefreshToken, refreshExpiry]
    );

    res.json({ success: true, data: { accessToken, refreshToken: newRefreshToken } });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Refresh token invalide.' });
  }
};

// ── GET PROFILE ───────────────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    const result = await query(
      'SELECT id, full_name, gender, age, email, phone, role, avatar_url, is_active, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── UPDATE PROFILE ────────────────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { full_name, phone, age, gender } = req.body;
  const avatar_url = req.file?.path || null;

  try {
    const fields = [];
    const values = [];
    let idx = 1;

    if (full_name) { fields.push(`full_name = $${idx++}`); values.push(full_name); }
    if (phone !== undefined) { fields.push(`phone = $${idx++}`); values.push(phone || null); }
    if (age) { fields.push(`age = $${idx++}`); values.push(parseInt(age)); }
    if (gender) { fields.push(`gender = $${idx++}`); values.push(gender); }
    if (avatar_url) { fields.push(`avatar_url = $${idx++}`); values.push(avatar_url); }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: 'Aucune donnée à mettre à jour.' });
    }

    values.push(req.user.id);
    const result = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}
       RETURNING id, full_name, gender, age, email, phone, role, avatar_url, created_at`,
      values
    );

    res.json({ success: true, message: 'Profil mis à jour.', data: result.rows[0] });
  } catch (error) {
    console.error('UpdateProfile error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── CHANGE PASSWORD ───────────────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { current_password, new_password } = req.body;

  try {
    const result = await query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    const user = result.rows[0];

    const isMatch = await bcrypt.compare(current_password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Mot de passe actuel incorrect.' });
    }

    const hashedPassword = await bcrypt.hash(new_password, 12);
    await query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, req.user.id]);

    // Invalider tous les refresh tokens
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [req.user.id]);

    res.json({ success: true, message: 'Mot de passe modifié. Reconnectez-vous.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── FORGOT PASSWORD ───────────────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email } = req.body;

  try {
    const result = await query('SELECT id, full_name FROM users WHERE email = $1', [email]);

    // Toujours répondre OK (sécurité : ne pas révéler si l'email existe)
    if (!result.rows.length) {
      return res.json({ success: true, message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' });
    }

    const user = result.rows[0];
    const { token, hash } = generateResetToken();
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 heure

    await query(
      'UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE id = $3',
      [hash, expires, user.id]
    );

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${token}`;

    await sendMail({
      to: email,
      subject: 'Réinitialisation de mot de passe — Wahonù',
      html: emailTemplates.resetPassword(user.full_name, resetUrl),
    });

    res.json({ success: true, message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' });
  } catch (error) {
    console.error('ForgotPassword error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── RESET PASSWORD ────────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { token } = req.params;
  const { password } = req.body;

  try {
    const hash = crypto.createHash('sha256').update(token).digest('hex');

    const result = await query(
      'SELECT id FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()',
      [hash]
    );

    if (!result.rows.length) {
      return res.status(400).json({ success: false, message: 'Token invalide ou expiré.' });
    }

    const userId = result.rows[0].id;
    const hashedPassword = await bcrypt.hash(password, 12);

    await query(
      'UPDATE users SET password = $1, reset_password_token = NULL, reset_password_expires = NULL WHERE id = $2',
      [hashedPassword, userId]
    );

    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [userId]);

    res.json({ success: true, message: 'Mot de passe réinitialisé. Vous pouvez vous connecter.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── DELETE ACCOUNT ────────────────────────────────────────────────────────
exports.deleteAccount = async (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ success: false, message: 'Mot de passe requis pour supprimer le compte.' });
  }

  try {
    const result = await query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await bcrypt.compare(password, result.rows[0].password);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Mot de passe incorrect.' });
    }

    await query('DELETE FROM users WHERE id = $1', [req.user.id]);
    res.json({ success: true, message: 'Compte supprimé définitivement.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};
