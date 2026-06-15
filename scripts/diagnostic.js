const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('../models/Product');

dotenv.config();

async function runDiagnostic() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  const totalCount = await Product.countDocuments();
  const products = await Product.find({});
  const missingImages = products.filter(p => !p.image);
  
  console.log(`Diagnostic Report`);
  console.log(`=================`);
  console.log(`Total Products: ${totalCount}`);
  console.log(`Products Missing 'image' Field: ${missingImages.length}`);
  
  if (missingImages.length > 0) {
    console.log(`\nSample of missing images:`);
    missingImages.slice(0, 5).forEach(p => console.log(`- ${p.name}`));
  }
  
  console.log(`\nChecking one product:`);
  const sample = await Product.findOne().sort({ createdAt: -1 });
  console.log(JSON.stringify(sample, null, 2));

  mongoose.connection.close();
}

runDiagnostic().catch(console.error);
