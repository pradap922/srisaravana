const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

async function runMigration() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  
  const products = await db.collection('products').find({}).toArray();
  let totalProducts = products.length;
  let withImageCount = 0;
  let missingImageCount = 0;
  let repairedCount = 0;
  
  for (const product of products) {
    let repaired = false;
    
    // Check if image is missing but image2 exists
    if ((!product.image || product.image === "") && product.image2) {
      await db.collection('products').updateOne(
        { _id: product._id },
        { 
          $set: { image: product.image2 },
          $unset: { image2: "" } 
        }
      );
      repaired = true;
      repairedCount++;
      withImageCount++;
      console.log(`[Repaired] ${product.name}: ${product.image2}`);
    } else if (product.image) {
      withImageCount++;
      console.log(`[OK] ${product.name} -> ${product.image}`);
    } else {
      missingImageCount++;
      console.log(`[Missing] ${product.name}`);
    }
  }
  
  console.log('\n--- Migration Report ---');
  console.log(`Total Products: ${totalProducts}`);
  console.log(`Products with Images: ${withImageCount}`);
  console.log(`Products Missing Images: ${missingImageCount}`);
  console.log(`Products Successfully Repaired: ${repairedCount}`);

  mongoose.connection.close();
}

runMigration().catch(console.error);
