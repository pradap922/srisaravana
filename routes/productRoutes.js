const express = require('express');
const multer = require('multer');
const {
  getProducts,
  getTrendingProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductReview,
  importProducts
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', getProducts);
router.get('/trending', getTrendingProducts);
router.get('/:slug', getProductBySlug);

router.post('/', protect, authorize('admin', 'super-admin'), createProduct);
router.put('/:id', protect, authorize('admin', 'super-admin'), updateProduct);
router.delete('/:id', protect, authorize('admin', 'super-admin'), deleteProduct);

router.post('/import', protect, authorize('admin', 'super-admin'), upload.single('file'), importProducts);

router.post('/:id/reviews', protect, createProductReview);

module.exports = router;
