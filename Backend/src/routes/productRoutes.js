const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect, authorize, ownsProduct } = require('../middleware/auth');
const { uploadProduct } = require('../config/cloudinary');
const { createProductValidator, updateProductValidator } = require('../validators/productValidators');

// Routes spécifiques AVANT les routes paramétriques
router.get('/vendor/my-products', protect, authorize('vendor', 'admin'), productController.getMyProducts);

// Public
router.get('/', productController.getProducts);
router.get('/:id', productController.getProduct);

// Protégées vendeur
router.post('/', protect, authorize('vendor', 'admin'), uploadProduct.single('image'), createProductValidator, productController.createProduct);
router.put('/:id', protect, ownsProduct, uploadProduct.single('image'), updateProductValidator, productController.updateProduct);
router.delete('/:id', protect, ownsProduct, productController.deleteProduct);

module.exports = router;
