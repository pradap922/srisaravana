const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const mockDb = require('../utils/mockDb');

// @desc    Get dashboard analytics
// @route   GET /api/analytics
// @access  Private/Admin
const getDashboardAnalytics = async (req, res) => {
  try {
    let totalRevenue = 0;
    let totalSalesCount = 0;
    let customerCount = 0;
    let lowStockCount = 0;
    let recentOrders = [];
    let monthlySales = [];
    let categoryDistribution = {};

    // Real database aggregates
      const filter = req.query.filter || 'monthly';
      const validOrders = await Order.find({ status: { $ne: 'Cancelled' } });
      totalSalesCount = validOrders.length;
      totalRevenue = validOrders.reduce((sum, o) => sum + o.totalPrice, 0);

      customerCount = await User.countDocuments({ role: 'customer' });
      lowStockCount = await Product.countDocuments({ stock: { $lte: 10 } });

      const rawRecent = await Order.find({})
        .populate('user', 'name')
        .sort('-createdAt')
        .limit(5);

      recentOrders = rawRecent.map(o => ({
        id: o._id,
        userName: o.user ? o.user.name : 'Unknown User',
        totalPrice: o.totalPrice,
        status: o.status,
        createdAt: o.createdAt
      }));

      // Group sales via aggregation pipeline based on filter
      let groupStage;
      if (filter === 'daily') {
        groupStage = {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } },
          revenue: { $sum: "$totalPrice" },
          orders: { $sum: 1 }
        };
      } else {
        groupStage = {
          _id: { $month: "$createdAt" },
          revenue: { $sum: "$totalPrice" },
          orders: { $sum: 1 }
        };
      }

      const salesAggregate = await Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: groupStage },
        { $sort: { "_id": 1 } }
      ]);

      let startDate;
      const now = new Date();
      if (filter === 'daily') {
        startDate = new Date(now.setHours(0,0,0,0));
      } else {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      // Top Products
      const topProductsAgg = await Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: startDate } } },
        { $unwind: "$orderItems" },
        { $group: {
            _id: "$orderItems.name",
            qtySold: { $sum: "$orderItems.qty" },
            revenue: { $sum: { $multiply: ["$orderItems.qty", "$orderItems.price"] } }
        }},
        { $sort: { qtySold: -1 } },
        { $limit: 5 }
      ]);
      const topProducts = topProductsAgg.map(p => ({
        name: p._id,
        qtySold: p.qtySold,
        revenue: p.revenue
      }));

      // Top Customers
      const topCustomersAgg = await Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, createdAt: { $gte: startDate } } },
        { $group: {
            _id: "$user",
            ordersCount: { $sum: 1 },
            totalSpent: { $sum: "$totalPrice" }
        }},
        { $sort: { totalSpent: -1 } },
        { $limit: 5 }
      ]);

      const populatedCustomers = await User.populate(topCustomersAgg, { path: '_id', select: 'name email' });
      const topCustomers = populatedCustomers.map(c => ({
        id: c._id?._id || 'guest',
        name: c._id?.name || 'Guest User',
        email: c._id?.email || 'N/A',
        ordersCount: c.ordersCount,
        totalSpent: c.totalSpent
      }));

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      monthlySales = salesAggregate.map(item => ({
        name: filter === 'daily' ? item._id : (monthNames[item._id - 1] || 'Month'),
        revenue: Math.round(item.revenue * 100) / 100,
        orders: item.orders
      }));

      if (monthlySales.length === 0) {
        monthlySales = [{ name: filter === 'daily' ? new Date().toISOString().split('T')[0] : 'Jun', revenue: 0, orders: 0 }];
      }

      // Category counts
      const products = await Product.find({});
      products.forEach(p => {
        categoryDistribution[p.category] = (categoryDistribution[p.category] || 0) + 1;
      });

    // Convert categoryDistribution map to array for standard charting
    const categoryData = Object.keys(categoryDistribution).map(cat => ({
      name: cat,
      value: categoryDistribution[cat]
    }));

    res.json({
      success: true,
      analytics: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalSalesCount,
        customerCount,
        lowStockCount,
        recentOrders,
        monthlySales,
        categoryDistribution: categoryData,
        topProducts,
        topCustomers
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDashboardAnalytics };
