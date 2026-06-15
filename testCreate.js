const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const connectDB = require('./config/db');
const productService = require('./services/productService');

async function test() {
  await connectDB();
  try {
    const payload = {
      name: '5000 wala',
      slug: '5000-wala',
      sku: 'SKU-MOCK-655',
      description: 'Premium quality 5000 wala',
      category: 'Repeating Shots',
      subCategory: 'Repeating Shots',
      stock: 100,
      price: 1200,
      images: ['https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers'],
      thumbnail: '',
      safetyInstructions: 'Light outdoors on dry ground from safe distance.',
      lowSmokeLabel: true,
      soundLevel: '120dB (Heavy Burst)',
      isFeatured: false,
      effects: ['120dB (Heavy Burst)', 'Low Smoke']
    };
    const res = await productService.createProduct(payload);
    console.log('Success:', res);
  } catch (err) {
    console.error('Error:', err);
  }
  process.exit(0);
}
test();
