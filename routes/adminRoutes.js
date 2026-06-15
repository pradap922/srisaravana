const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const seedProducts = require('../scripts/seedProducts');
const ApiResponse = require('../utils/apiResponse');
const { getSettings, updateSetting, updateUniversalVideo, updateCategory, createCategory } = require('../controllers/adminController');

router.post('/seed-products', protect, authorize('admin', 'super-admin'), async (req, res, next) => {
  try {
    const report = await seedProducts();
    return new ApiResponse(true, 'Database seeded successfully', report).send(res);
  } catch (error) {
    next(error);
  }
});
router.get('/settings', getSettings); // Public or protect? The user needs to fetch this in the frontend freely if it's universal preview, but admin updates it. Wait, getting settings might be public. Let's make GET public.
router.post('/settings/universal-video', protect, authorize('admin', 'super-admin'), updateUniversalVideo);
router.put('/settings/:key', protect, authorize('admin', 'super-admin'), updateSetting);
router.put('/categories/:id', protect, authorize('admin', 'super-admin'), updateCategory);
router.post('/categories', protect, authorize('admin', 'super-admin'), createCategory);

module.exports = router;
