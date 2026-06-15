const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Customer Routes
router.post('/customer/register', authController.registerCustomer);
router.post('/customer/login', authController.loginCustomer);
router.put('/customer/update', protect, authController.updateCustomerProfile);

// Admin Routes
router.post('/admin/google', authController.adminGoogleAuth);
const { authorize } = require('../middleware/auth');
router.get('/customers', protect, authorize('admin', 'super-admin', 'staff-admin', 'superadmin'), authController.getCustomers);

// Profile
router.get('/me', protect, authController.getUserProfile);

module.exports = router;
