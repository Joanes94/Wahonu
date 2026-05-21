const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Erreur serveur interne.';

  // Erreur Multer (upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'Fichier trop volumineux. Maximum 5MB.';
  }

  // Erreur PostgreSQL
  if (err.code === '23505') {
    statusCode = 409;
    const field = err.detail?.match(/\((.+?)\)/)?.[1] || 'champ';
    message = `Cette valeur existe déjà pour : ${field}.`;
  }
  if (err.code === '23503') {
    statusCode = 400;
    message = 'Référence invalide (clé étrangère).';
  }

  // JWT
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token invalide.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expiré.';
  }

  if (process.env.NODE_ENV === 'development') {
    console.error('🔴 Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
};

module.exports = { errorHandler, notFound };
