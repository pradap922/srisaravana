require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('./models/Order');
const User = require('./models/User');

async function checkOrders() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const orders = await Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email mobileNumber');
    console.log('Recent 5 Orders:');
    console.log(JSON.stringify(orders, null, 2));

    const users = await User.find().sort({ createdAt: -1 }).limit(5);
    console.log('\nRecent 5 Users:');
    console.log(JSON.stringify(users, null, 2));

  } catch (err) {
    console.error('Error:', err);
  } finally {
    mongoose.disconnect();
  }
}

checkOrders();
