require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('./models/Order');

async function test() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');
  
  const paidOrders = await Order.find({ isPaid: true });
  console.log('Total Paid Orders:', paidOrders.length);
  console.log('Total Revenue:', paidOrders.reduce((sum, o) => sum + o.totalPrice, 0));
  if (paidOrders.length > 0) {
    console.log('Sample Order createdAt:', paidOrders[0].createdAt, 'type:', typeof paidOrders[0].createdAt);
  }

  const salesAggregate = await Order.aggregate([
    { $match: { isPaid: true } },
    {
      $group: {
        _id: { $month: "$createdAt" },
        revenue: { $sum: "$totalPrice" },
        orders: { $sum: 1 }
      }
    },
    { $sort: { "_id": 1 } }
  ]);
  
  console.log('Aggregation result:', JSON.stringify(salesAggregate, null, 2));

  process.exit(0);
}

test().catch(console.error);
