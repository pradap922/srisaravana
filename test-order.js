const mongoose = require('mongoose');
require('dotenv').config();

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const Product = require('./models/Product');
  const orderService = require('./services/orderService');

  const prodId = '6a1d195822a13ba36b46745e';
  const userId = '6a1ac8a67867081ecf5a61ce';

  let p = await Product.findById(prodId);
  console.log('Stock before:', p.stock);

  const orderData = {
    orderItems: [{ product: prodId, qty: 1, price: p.price, name: p.name, image: p.image }],
    shippingAddress: { street: '123 Test St', city: 'City', state: 'Tamil Nadu', zip: '123456' },
    paymentMethod: 'COD'
  };

  const res = await orderService.createOrder(userId, orderData);
  console.log('Order created for COD');

  p = await Product.findById(prodId);
  console.log('Stock after COD:', p.stock);

  // Now test Razorpay payment
  const orderData2 = {
    orderItems: [{ product: prodId, qty: 1, price: p.price, name: p.name, image: p.image }],
    shippingAddress: { street: '123 Test St', city: 'City', state: 'Tamil Nadu', zip: '123456' },
    paymentMethod: 'Razorpay'
  };

  const res2 = await orderService.createOrder(userId, orderData2);
  console.log('Order created for Razorpay, stock should not be reduced yet');
  p = await Product.findById(prodId);
  console.log('Stock after Razorpay create:', p.stock);

  const crypto = require('crypto');
  const orderId = res2.order._id;
  const razorpayPaymentId = 'pay_mock_' + Date.now();
  const signature = crypto.createHmac('sha256', process.env.RAZORPAY_SECRET)
    .update(res2.razorpayOrder.id + '|' + razorpayPaymentId)
    .digest('hex');

  await orderService.verifyPayment(orderId, razorpayPaymentId, signature);
  console.log('Razorpay verifyPayment called');

  p = await Product.findById(prodId);
  console.log('Stock after Razorpay verify:', p.stock);

  process.exit(0);
};

run().catch(console.error);
