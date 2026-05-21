const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

// Client
router.post('/validate-cart',           protect,                        ctrl.validateCart);
router.post('/',                        protect,                        ctrl.createOrder);
router.get('/my-orders',                protect,                        ctrl.getMyOrders);

// Vendeur
router.get('/shop-orders',              protect, authorize('vendor','admin'), ctrl.getShopOrders);
router.patch('/:id/status',             protect, authorize('vendor','admin'), ctrl.updateOrderStatus);

// Détail (client + vendeur + admin)
router.get('/:id',                      protect,                        ctrl.getOrder);

// Admin
router.get('/',                         protect, authorize('admin'),    ctrl.getAllOrders);

module.exports = router;
