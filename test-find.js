const mongoose = require('mongoose');
mongoose.connect('mongodb://127.0.0.1:41105/').then(async () => {
  const Product = require('./models/Product');
  const p = await Product.findOne({ sku: 'SF-URR8JD' });
  console.log(p);
  process.exit(0);
});
