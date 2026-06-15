const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: String,
  slug: String,
  description: String,
  price: Number,
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  stock: Number,
  isAvailable: Boolean,
  images: [String],
}, { timestamps: true });

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

async function testPersistence() {
  await mongoose.connect('mongodb+srv://pradaprajendhran_db_user:qmexsolution%40crackers@saravanavelcrackers.rzdtq2i.mongodb.net/sparkfest?retryWrites=true&w=majority&appName=saravanavelcrackers');
  
  const sampleProduct = new Product({
    name: 'Atlas Test Firecracker',
    slug: 'atlas-test-firecracker-' + Date.now(),
    description: 'This is a persistence test',
    price: 99,
    stock: 100,
    isAvailable: true,
    images: []
  });
  
  await sampleProduct.save();
  console.log("Successfully created product with ID:", sampleProduct._id);
  
  const found = await Product.findById(sampleProduct._id);
  console.log("Verified persistence! Product found in Atlas:", found.name);
  
  process.exit(0);
}

testPersistence();
