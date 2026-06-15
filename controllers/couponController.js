const Coupon = require('../models/Coupon');
const mockDb = require('../utils/mockDb');

// @desc    Validate coupon code
// @route   POST /api/coupons/validate
// @access  Private
const validateCoupon = async (req, res) => {
  const { code, orderAmount } = req.body;

  if (!code) {
    return res.status(400).json({ success: false, message: 'Please enter a coupon code' });
  }

  try {
    let coupon;

    coupon = await Coupon.findOne({ code: code.toUpperCase() });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid coupon code' });
    }

    if (!coupon.isActive) {
      return res.status(400).json({ success: false, message: 'Coupon is no longer active' });
    }

    const today = new Date();
    if (new Date(coupon.expiryDate) < today) {
      return res.status(400).json({ success: false, message: 'Coupon has expired' });
    }

    if (orderAmount < coupon.minOrderValue) {
      return res.status(400).json({ 
        success: false, 
        message: `Minimum order amount of ₹${coupon.minOrderValue} required for this coupon.` 
      });
    }

    res.json({
      success: true,
      message: 'Coupon applied successfully!',
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all coupons (Admin only)
// @route   GET /api/coupons
// @access  Private/Admin
const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find({});
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new coupon (Admin only)
// @route   POST /api/coupons
// @access  Private/Admin
const createCoupon = async (req, res) => {
  const { code, discountType, discountValue, minOrderValue, expiryDate } = req.body;

  if (!code || !discountValue || !expiryDate) {
    return res.status(400).json({ success: false, message: 'Please provide code, value, and expiry date' });
  }

  try {
    const couponExists = await Coupon.findOne({ code: code.toUpperCase() });
      if (couponExists) {
        return res.status(400).json({ success: false, message: 'Coupon code already exists' });
      }

      const coupon = await Coupon.create({
        code: code.toUpperCase(),
        discountType,
        discountValue,
        minOrderValue,
        expiryDate
      });

      res.status(201).json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { validateCoupon, getCoupons, createCoupon };
