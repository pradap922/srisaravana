const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const wipeData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGODB_URI);
    
    console.log('Wiping products collection...');
    await mongoose.connection.db.collection('products').deleteMany({});
    
    console.log('Wiping categories collection...');
    await mongoose.connection.db.collection('categories').deleteMany({});
    
    console.log('✅ Successfully removed all products and categories from the database!');
    process.exit(0);
  } catch (error) {
    console.error('Error wiping data:', error);
    process.exit(1);
  }
};

wipeData();
