const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { uploadAvatar } = require('../config/cloudinary');
const {
  registerValidator, loginValidator, forgotPasswordValidator,
  resetPasswordValidator, changePasswordValidator, updateProfileValidator
} = require('../validators/authValidators');

router.post('/register', registerValidator, authController.register);
router.post('/login', loginValidator, authController.login);
router.post('/logout', protect, authController.logout);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', forgotPasswordValidator, authController.forgotPassword);
router.put('/reset-password/:token', resetPasswordValidator, authController.resetPassword);

// Routes protégées (profil)
router.get('/profile', protect, authController.getProfile);
router.put('/profile', protect, uploadAvatar.single('avatar'), updateProfileValidator, authController.updateProfile);
router.put('/change-password', protect, changePasswordValidator, authController.changePassword);
router.delete('/account', protect, authController.deleteAccount);

module.exports = router;
