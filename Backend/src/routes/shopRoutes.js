const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { protect, authorize, ownsShop } = require('../middleware/auth');
const { uploadLogo, uploadBanner } = require('../config/cloudinary');
const { createShopValidator, updateShopValidator } = require('../validators/shopValidators');

// Public
router.get('/', shopController.getShops);
router.get('/vendor/my-shops', protect, authorize('vendor', 'admin'), shopController.getMyShops);
router.get('/:idOrSlug', shopController.getShop);
router.get('/:shopId/products', shopController.getShopProducts);

// Protégées vendeur
router.post('/', protect, authorize('vendor', 'admin'), createShopValidator, shopController.createShop);
router.put('/:id', protect, ownsShop, updateShopValidator, shopController.updateShop);
router.put('/:id/logo', protect, ownsShop, uploadLogo.single('logo'), shopController.updateShopLogo);
router.put('/:id/banner', protect, ownsShop, uploadBanner.single('banner'), shopController.updateShopBanner);
router.delete('/:id', protect, ownsShop, shopController.deleteShop);

module.exports = router;
