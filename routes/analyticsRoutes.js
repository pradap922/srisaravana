const express = require('express');
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, authorize('admin', 'super-admin'), getDashboardAnalytics);

module.exports = router;
