const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('./models/Product');
const fs = require('fs');

dotenv.config({ path: '.env' });

async function testPipeline() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected.');

    // 1. Create a dummy base64 string
    const dummyBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    console.log('1. Mock file selected. length:', dummyBase64.length);

    // 2. Prepare Payload
    const payload = {
      name: 'Test Upload Pipeline',
      slug: 'test-upload-' + Date.now(),
      description: 'Testing if image saves',
      category: 'Others',
      stock: 10,
      price: 100,
      image: dummyBase64,
      images: [dummyBase64]
    };
    
    console.log('4. Submit Payload image length:', payload.image.length);

    // 6. Simulate Backend Controller saving
    console.log('6. Backend Controller received image length:', payload.image.length);

    // 8. MongoDB Persistence
    console.log('Saving to MongoDB...');
    const product = await Product.create(payload);
    console.log('Saved product ID:', product._id);

    // Verify
    const savedProduct = await Product.findById(product._id);
    console.log('8. MongoDB Verified image length:', savedProduct.image ? savedProduct.image.length : 'NULL');

    // Clean up
    await Product.findByIdAndDelete(product._id);
    console.log('Cleaned up.');

    process.exit(0);
  } catch (err) {
    console.error('Error during pipeline test:', err);
    process.exit(1);
  }
}

testPipeline();
