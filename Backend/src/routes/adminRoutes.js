const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// Toutes les routes admin nécessitent d'être admin
router.use(protect, authorize('admin'));

router.get('/dashboard', adminController.getDashboardStats);

// Gestion utilisateurs
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id/toggle-active', adminController.toggleUserActive);
router.patch('/users/:id/suspend', adminController.suspendUser);
router.patch('/users/:id/unsuspend', adminController.unsuspendUser);
router.delete('/users/:id', adminController.deleteUser);

// Gestion boutiques
router.patch('/shops/:shopId/toggle', adminController.toggleShop);

module.exports = router;
