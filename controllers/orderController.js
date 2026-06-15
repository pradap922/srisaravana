const orderService = require('../services/orderService');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/apiResponse');

exports.createOrder = catchAsync(async (req, res) => {
  const result = await orderService.createOrder(req.user._id, req.body);
  return new ApiResponse(true, 'Order created', result, 201).send(res);
});

exports.verifyPayment = catchAsync(async (req, res) => {
  const { orderId, razorpayPaymentId, razorpaySignature } = req.body;
  if (!orderId || !razorpayPaymentId) {
    return new ApiResponse(false, 'Payment details missing', null, 400).send(res);
  }
  const order = await orderService.verifyPayment(orderId, razorpayPaymentId, razorpaySignature);
  return new ApiResponse(true, 'Payment verified and stock updated', { order }).send(res);
});

exports.getMyOrders = catchAsync(async (req, res) => {
  const { page, limit } = req.query;
  const result = await orderService.getMyOrders(req.user._id, page, limit);
  return new ApiResponse(true, 'Orders fetched', result).send(res);
});

exports.getOrders = catchAsync(async (req, res) => {
  const { page, limit } = req.query;
  const result = await orderService.getOrders(page, limit);
  return new ApiResponse(true, 'Orders fetched', result).send(res);
});

exports.updateOrderStatus = catchAsync(async (req, res) => {
  const { status, trackingNumber } = req.body;
  if (!status) {
    return new ApiResponse(false, 'Please provide a status', null, 400).send(res);
  }
  const order = await orderService.updateOrderStatus(req.params.id, status, trackingNumber);
  return new ApiResponse(true, `Status updated to ${status}`, { order }).send(res);
});

exports.cancelOrder = catchAsync(async (req, res) => {
  const result = await orderService.cancelOrder(req.params.id, req.user._id);
  return new ApiResponse(true, 'Order cancelled successfully', result).send(res);
});
