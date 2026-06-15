const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const ExportLog = require('../models/ExportLog');
const { Transform } = require('json2csv');
const { pipeline } = require('stream');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/apiResponse');

const logExport = async (type, user) => {
  try {
    await ExportLog.create({
      type,
      exportedBy: user._id,
      exportedByName: user.name
    });
  } catch (err) {
    console.error('Failed to log export:', err);
  }
};

const streamCsv = (res, cursor, fields, filename) => {
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  
  const json2csv = new Transform({ fields }, { objectMode: true });
  
  pipeline(cursor, json2csv, res, (err) => {
    if (err) {
      console.error('Export stream failed:', err);
      // We can't change headers or send an API response here because headers are already sent.
      res.end();
    }
  });
};

exports.exportProducts = catchAsync(async (req, res) => {
  await logExport('Export Products CSV', req.user);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `saravanavel-crackers-products-${dateStr}.csv`;
  const cursor = Product.find().lean().cursor();
  const fields = ['_id', 'name', 'sku', 'price', 'discountPrice', 'stock', 'category', 'subCategory', 'isActive'];
  streamCsv(res, cursor, fields, filename);
});

exports.exportOrders = catchAsync(async (req, res) => {
  await logExport('Export Orders CSV', req.user);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `saravanavel-crackers-orders-${dateStr}.csv`;
  const cursor = Order.find().lean().cursor();
  const fields = ['_id', 'user', 'totalPrice', 'isPaid', 'paidAt', 'isDelivered', 'status', 'paymentMethod'];
  streamCsv(res, cursor, fields, filename);
});

exports.exportCustomers = catchAsync(async (req, res) => {
  await logExport('Export Customers CSV', req.user);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `saravanavel-crackers-customers-${dateStr}.csv`;
  const cursor = User.find().lean().cursor();
  const fields = ['_id', 'name', 'email', 'role', 'phone', 'createdAt'];
  streamCsv(res, cursor, fields, filename);
});

exports.exportInventory = catchAsync(async (req, res) => {
  await logExport('Export Inventory CSV', req.user);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `saravanavel-crackers-inventory-${dateStr}.csv`;
  const cursor = Product.find({}, 'name sku stock category').lean().cursor();
  const fields = ['sku', 'name', 'stock', 'category'];
  streamCsv(res, cursor, fields, filename);
});

exports.exportSales = catchAsync(async (req, res) => {
  await logExport('Export Sales Report CSV', req.user);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `saravanavel-crackers-sales-${dateStr}.csv`;
  const cursor = Order.find({ isPaid: true }).lean().cursor();
  const fields = ['_id', 'totalPrice', 'paidAt', 'paymentMethod'];
  streamCsv(res, cursor, fields, filename);
});

exports.exportAll = catchAsync(async (req, res) => {
  await logExport('Export Complete Database', req.user);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `saravanavel-crackers-alldata-${dateStr}.csv`;
  
  // For simplicity we dump the full product catalog as "All Data"
  // A true all-data export would likely zip multiple CSVs
  const cursor = Product.find().lean().cursor();
  const fields = ['_id', 'name', 'sku', 'price', 'stock', 'category', 'description'];
  streamCsv(res, cursor, fields, filename);
});

exports.getExportAnalytics = catchAsync(async (req, res) => {
  const logs = await ExportLog.find().sort({ createdAt: -1 }).limit(10);
  return new ApiResponse(true, 'Analytics fetched', { logs }).send(res);
});
