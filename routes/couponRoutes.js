const express = require('express');
const { validateCoupon, getCoupons, createCoupon } = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/validate', protect, validateCoupon);
router.get('/', protect, authorize('admin', 'super-admin'), getCoupons);
router.post('/', protect, authorize('admin', 'super-admin'), createCoupon);

module.exports = router;
