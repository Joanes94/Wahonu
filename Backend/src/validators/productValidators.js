const { body } = require('express-validator');

const createProductValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Le nom du produit est requis.')
    .isLength({ min: 2, max: 200 }).withMessage('Le nom doit contenir entre 2 et 200 caractères.'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('La description ne peut pas dépasser 2000 caractères.'),

  body('price')
    .notEmpty().withMessage('Le prix est requis.')
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif.'),

  body('stock')
    .notEmpty().withMessage('Le stock est requis.')
    .isInt({ min: 0 }).withMessage('Le stock doit être un entier positif ou nul.'),

  body('category')
    .optional()
    .isIn([
      'mode', 'electronique', 'alimentation', 'beaute', 'maison',
      'artisanat', 'agriculture', 'services', 'informatique', 'sport', 'autre'
    ]).withMessage('Catégorie invalide.'),

  body('shop_id')
    .notEmpty().withMessage('L\'ID de la boutique est requis.')
    .isUUID().withMessage('ID de boutique invalide.'),
];

const updateProductValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 }).withMessage('Le nom doit contenir entre 2 et 200 caractères.'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }),

  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif.'),

  body('stock')
    .optional()
    .isInt({ min: 0 }).withMessage('Le stock doit être un entier positif ou nul.'),

  body('category')
    .optional()
    .isIn([
      'mode', 'electronique', 'alimentation', 'beaute', 'maison',
      'artisanat', 'agriculture', 'services', 'informatique', 'sport', 'autre'
    ]).withMessage('Catégorie invalide.'),
];

module.exports = { createProductValidator, updateProductValidator };
