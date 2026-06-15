const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/../.env' });
const Product = require('../models/Product');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB Connected...');
  } catch (err) {
    console.error('Error connecting to DB:', err);
    process.exit(1);
  }
};

const setUniversalPreview = async () => {
  await connectDB();
  
  const result = await Product.updateMany(
    {}, // all products
    { $set: { previewVideo: '/previews/crackers-blast.mp4' } }
  );
  
  console.log(`Successfully updated ${result.modifiedCount} products with universal preview video.`);
  process.exit();
};

setUniversalPreview();
