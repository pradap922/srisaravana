const express = require('express');
const {
  createOrder,
  verifyPayment,
  getMyOrders,
  getOrders,
  updateOrderStatus,
  cancelOrder
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, createOrder);
router.post('/verify', protect, verifyPayment);
router.get('/my-orders', protect, getMyOrders);
router.put('/:id/cancel', protect, cancelOrder);

router.get('/', protect, authorize('admin', 'super-admin'), getOrders);
router.put('/:id/status', protect, authorize('admin', 'super-admin'), updateOrderStatus);

module.exports = router;
