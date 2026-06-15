const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const logger = require('../utils/logger');
const mongoose = require('mongoose');

exports.razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      logger.error('RAZORPAY_WEBHOOK_SECRET is missing');
      return res.status(500).json({ success: false, message: 'Server config error' });
    }

    const signature = req.headers['x-razorpay-signature'];
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (expectedSignature !== signature && process.env.NODE_ENV === 'production') {
      logger.warn('Invalid Razorpay webhook signature');
      return res.status(400).json({ success: false, message: 'Invalid signature' });
    }

    const { event, payload } = req.body;
    const payment = payload.payment.entity;
    const orderIdStr = payment.order_id; // Razorpay order id

    logger.info(`Received Razorpay Webhook Event: ${event} for order: ${orderIdStr}`);

    if (!orderIdStr) return res.status(400).send('No order ID in payload');

    const order = await Order.findOne({ 'paymentResult.id': orderIdStr });
    if (!order) {
      logger.error(`Order not found for Razorpay Order ID: ${orderIdStr}`);
      return res.status(404).send('Order not found');
    }

    if (order.status === 'Paid' || order.status === 'Processing') {
      // Idempotency: Already processed
      return res.status(200).send('Already processed');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      if (event === 'payment.captured' || event === 'payment.authorized') {
        order.isPaid = true;
        order.paidAt = Date.now();
        order.status = 'Processing';
        order.paymentResult = {
          ...order.paymentResult,
          status: 'success',
          id: payment.id,
          webhookStatus: event
        };

        await order.save({ session });

        // Deduct inventory securely within transaction
        for (const item of order.orderItems) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: -item.qty }
          }, { session });
        }
      } else if (event === 'payment.failed') {
        order.status = 'Failed';
        order.paymentResult = {
          ...order.paymentResult,
          status: 'failed',
          webhookStatus: event,
          failureReason: payment.error_description || 'Unknown error'
        };
        await order.save({ session });
      } else if (event === 'refund.processed') {
         order.status = 'Refunded';
         order.paymentResult.webhookStatus = event;
         await order.save({ session });
         // Restock items
         for (const item of order.orderItems) {
           await Product.findByIdAndUpdate(item.product, {
             $inc: { stock: item.qty }
           }, { session });
         }
      }

      await session.commitTransaction();
      session.endSession();

      return res.status(200).json({ success: true });
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  } catch (error) {
    logger.error(`Webhook Error: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
