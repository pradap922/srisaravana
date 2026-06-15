const mongoose = require('mongoose');
require('dotenv').config();

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const Product = require('./models/Product');
  const Order = require('./models/Order');
  const orderService = require('./services/orderService');

  const prodId = '6a1d195822a13ba36b46745e';
  const userId = '6a1ac8a67867081ecf5a61ce';

  let p = await Product.findById(prodId);
  console.log('Stock before mock Razorpay order:', p.stock);

  // Manually create an order simulating Razorpay
  const order = await Order.create({
    user: userId,
    orderItems: [{ product: prodId, qty: 3, price: p.price, name: p.name, image: p.image, gstAmount: 18 }],
    shippingAddress: { street: '123 Test St', city: 'City', state: 'Tamil Nadu', zip: '123456' },
    paymentMethod: 'Razorpay',
    itemsPrice: p.price * 3,
    gstPrice: 18,
    shippingPrice: 0,
    discountPrice: 0,
    totalPrice: p.price * 3 + 18,
    status: 'Pending',
    paymentResult: { id: 'order_mock_123', status: 'created' }
  });

  console.log('Order created manually:', order._id);

  // Now verify payment
  const crypto = require('crypto');
  const razorpayPaymentId = 'pay_mock_' + Date.now();
  const signature = crypto.createHmac('sha256', process.env.RAZORPAY_SECRET)
    .update('order_mock_123' + '|' + razorpayPaymentId)
    .digest('hex');

  await orderService.verifyPayment(order._id, razorpayPaymentId, signature);
  console.log('Razorpay verifyPayment called');

  p = await Product.findById(prodId);
  console.log('Stock after Razorpay verify:', p.stock);

  process.exit(0);
};

run().catch(console.error);
