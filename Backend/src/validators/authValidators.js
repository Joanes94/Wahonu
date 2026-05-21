const { body } = require('express-validator');

const registerValidator = [
  body('full_name')
    .trim()
    .notEmpty().withMessage('Le nom complet est requis.')
    .isLength({ min: 2, max: 100 }).withMessage('Le nom doit contenir entre 2 et 100 caractères.'),

  body('gender')
    .notEmpty().withMessage('Le genre est requis.')
    .isIn(['homme', 'femme', 'autre']).withMessage('Genre invalide.'),

  body('age')
    .notEmpty().withMessage('L\'âge est requis.')
    .isInt({ min: 16, max: 120 }).withMessage('Vous devez avoir au moins 16 ans.'),

  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis.')
    .isEmail().withMessage('Email invalide.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Le mot de passe est requis.')
    .isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Le mot de passe doit contenir au moins une minuscule, une majuscule et un chiffre.'),

  body('password_confirm')
    .notEmpty().withMessage('La confirmation du mot de passe est requise.')
    .custom((value, { req }) => {
      if (value !== req.body.password) throw new Error('Les mots de passe ne correspondent pas.');
      return true;
    }),

  body('phone')
    .optional()
    .matches(/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/)
    .withMessage('Numéro de téléphone invalide.'),

  body('role')
    .optional()
    .isIn(['client', 'vendor']).withMessage('Rôle invalide. Choisissez client ou vendor.'),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis.')
    .isEmail().withMessage('Email invalide.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Le mot de passe est requis.'),
];

const forgotPasswordValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis.')
    .isEmail().withMessage('Email invalide.')
    .normalizeEmail(),
];

const resetPasswordValidator = [
  body('password')
    .notEmpty().withMessage('Le mot de passe est requis.')
    .isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Doit contenir minuscule, majuscule et chiffre.'),

  body('password_confirm')
    .notEmpty().withMessage('La confirmation est requise.')
    .custom((value, { req }) => {
      if (value !== req.body.password) throw new Error('Les mots de passe ne correspondent pas.');
      return true;
    }),
];

const changePasswordValidator = [
  body('current_password').notEmpty().withMessage('Le mot de passe actuel est requis.'),

  body('new_password')
    .notEmpty().withMessage('Le nouveau mot de passe est requis.')
    .isLength({ min: 8 }).withMessage('Minimum 8 caractères.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Doit contenir minuscule, majuscule et chiffre.')
    .custom((value, { req }) => {
      if (value === req.body.current_password) throw new Error('Le nouveau mot de passe doit être différent.');
      return true;
    }),

  body('password_confirm')
    .notEmpty().withMessage('La confirmation est requise.')
    .custom((value, { req }) => {
      if (value !== req.body.new_password) throw new Error('Les mots de passe ne correspondent pas.');
      return true;
    }),
];

const updateProfileValidator = [
  body('full_name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Le nom doit contenir entre 2 et 100 caractères.'),

  body('phone')
    .optional()
    .matches(/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/)
    .withMessage('Numéro de téléphone invalide.'),

  body('age')
    .optional()
    .isInt({ min: 16, max: 120 }).withMessage('Vous devez avoir au moins 16 ans.'),

  body('gender')
    .optional()
    .isIn(['homme', 'femme', 'autre']).withMessage('Genre invalide.'),
];

module.exports = {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
  updateProfileValidator,
};
