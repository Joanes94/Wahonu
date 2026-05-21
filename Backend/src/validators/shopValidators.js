const { body } = require('express-validator');

const createShopValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Le nom de la boutique est requis.')
    .isLength({ min: 2, max: 100 }).withMessage('Le nom doit contenir entre 2 et 100 caractères.'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('La description ne peut pas dépasser 1000 caractères.'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('La localisation ne peut pas dépasser 200 caractères.'),

  body('category')
    .optional()
    .isIn([
      'mode', 'electronique', 'alimentation', 'beaute', 'maison',
      'artisanat', 'agriculture', 'services', 'informatique', 'sport', 'autre'
    ]).withMessage('Catégorie invalide.'),
];

const updateShopValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Le nom doit contenir entre 2 et 100 caractères.'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('La description ne peut pas dépasser 1000 caractères.'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 200 }),

  body('category')
    .optional()
    .isIn([
      'mode', 'electronique', 'alimentation', 'beaute', 'maison',
      'artisanat', 'agriculture', 'services', 'informatique', 'sport', 'autre'
    ]).withMessage('Catégorie invalide.'),
];

module.exports = { createShopValidator, updateShopValidator };
