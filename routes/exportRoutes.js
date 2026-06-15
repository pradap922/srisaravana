const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  exportProducts,
  exportOrders,
  exportCustomers,
  exportInventory,
  exportSales,
  exportAll,
  getExportAnalytics
} = require('../controllers/exportController');

const router = express.Router();

router.use(protect);
router.use(authorize('admin', 'super-admin'));

router.get('/products', exportProducts);
router.get('/orders', exportOrders);
router.get('/customers', exportCustomers);
router.get('/inventory', exportInventory);
router.get('/sales', exportSales);
router.get('/all', exportAll);
router.get('/analytics', getExportAnalytics);

module.exports = router;
