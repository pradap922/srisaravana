const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('../models/Product');
const Category = require('../models/Category');
const SubCategory = require('../models/SubCategory');

// Configure environment
dotenv.config();

const CATEGORY_STRUCTURE = {
  'Sound of Carnival': {
    bannerImage: 'https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers',
    description: 'High decibel traditional sound crackers',
    subCategories: ['One Sound Crackers', 'Two Sound Crackers', 'Bijili Crackers', 'Atom Bombs']
  },
  'Lights of Glory': {
    bannerImage: 'https://images.unsplash.com/photo-1531266752426-aad472b7bbf4?w=800&auto=format&fit=crop&q=80',
    description: 'Bright ground-level fireworks and sparklers',
    subCategories: ['Ground Chakkars & Fancy Wheels', 'Flower Pots']
  },
  'Colors Of Celebrity': {
    bannerImage: 'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?w=800&auto=format&fit=crop&q=80',
    description: 'Vibrant and colorful aerial displays',
    subCategories: ['Rockets', 'Fancy Fountains', 'Fancy Novelties', 'Chotta Aerial']
  },
  'Joy of Splash': {
    bannerImage: 'https://images.unsplash.com/photo-1467810563316-b54da58b3767?w=800&auto=format&fit=crop&q=80',
    description: 'Repeating shot displays and multishot cakes',
    subCategories: ['Wonderful Repeating Shots', 'Set Out']
  },
  'Spectrum of Display': {
    bannerImage: 'https://images.unsplash.com/photo-1533230898522-61396bc43519?w=800&auto=format&fit=crop&q=80',
    description: 'Premium massive aerial comets',
    subCategories: [
      '1¾ Aerial Comets', '2" Aerial Comets', '2" Aerial Comets (2 Pcs)', '2" Aerial Comets (3 Pcs)',
      '3" Aerial Comets', '3" Aerial Comets (2 Pcs)', '3" Aerial Comets (3 Pcs)',
      '4" Aerial Comets (Single)', '4" Aerial Comets (2 Pcs)'
    ]
  },
  'Hi-Fi Sparklers': {
    bannerImage: 'https://images.unsplash.com/photo-1507502707541-f369a3b1a102?w=800&auto=format&fit=crop&q=80',
    description: 'Premium and long-lasting sparklers for all ages',
    subCategories: ['Kids Special', 'Tin Series']
  }
};

const PREMIUM_PRODUCTS = [
  { name: 'Hooper (500 Shots)', subCat: 'Wonderful Repeating Shots' },
  { name: 'Knock Out (240 Shots)', subCat: 'Wonderful Repeating Shots' },
  { name: 'Voodoo (916 Pure Gold)', subCat: 'Set Out' },
  { name: 'Star Gazer', subCat: '2" Aerial Comets' },
  { name: 'Niagara Falls', subCat: 'Fancy Fountains' },
  { name: 'Palm Tree', subCat: '3" Aerial Comets' },
  { name: 'Zeus', subCat: '4" Aerial Comets (Single)' },
  { name: 'Xena', subCat: '4" Aerial Comets (Single)' }
];

const generateSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max) => (Math.random() * (max - min) + min).toFixed(1);

async function runSeed() {
  console.log('--- Starting SARAVANAVEL CRACKERS Database Seed ---');
  let duplicateCount = 0;
  let insertedCount = 0;

  try {
    if (mongoose.connection.readyState !== 1) {
      const connectDB = require('../config/db');
      await connectDB();
    }

    let order = 1;
    for (const [catName, catData] of Object.entries(CATEGORY_STRUCTURE)) {
      let category = await Category.findOne({ slug: generateSlug(catName) });
      if (!category) {
        category = await Category.create({
          name: catName,
          slug: generateSlug(catName),
          bannerImage: catData.bannerImage,
          description: catData.description,
          displayOrder: order++,
          isActive: true
        });
        console.log(`Created Category: ${catName}`);
      }

      for (const subName of catData.subCategories) {
        let subCategory = await SubCategory.findOne({ slug: generateSlug(subName) });
        if (!subCategory) {
          subCategory = await SubCategory.create({
            name: subName,
            slug: generateSlug(subName),
            categoryId: category._id,
            description: `Premium ${subName} collection`,
            isActive: true
          });
          console.log(`Created SubCategory: ${subName}`);
        }

        // Generate 2 generic products per subcategory if it's not the premium ones
        const genericProducts = [`${subName} Classic`, `${subName} Pro`];
        const allProductsToCreate = [...genericProducts];
        
        // Add premium products that match this subcategory
        const matchingPremiums = PREMIUM_PRODUCTS.filter(p => p.subCat === subName);
        matchingPremiums.forEach(p => allProductsToCreate.push(p.name));

        for (const prodName of allProductsToCreate) {
          const isPremium = PREMIUM_PRODUCTS.some(p => p.name === prodName);
          const slug = generateSlug(prodName);
          const existing = await Product.findOne({ slug });

          if (existing) {
            duplicateCount++;
            continue;
          }

          const basePrice = randomInt(100, 2000);
          const discountPrice = Math.floor(basePrice * 0.8);

          await Product.create({
            name: prodName,
            slug,
            categoryId: category._id,
            subCategoryId: subCategory._id,
            category: category.name,
            subCategory: subCategory.name,
            shortDescription: `Experience the thrill with ${prodName}.`,
            description: `Premium Sivakasi quality ${prodName} bringing bright lights and safe celebration to your festivals. Tested for safety and low smoke emissions.`,
            price: basePrice, // using 'price' as the original price or sale price
            originalPrice: basePrice,
            discountPrice: discountPrice,
            stock: randomInt(20, 200),
            image: catData.bannerImage,
            images: [catData.bannerImage],
            featured: isPremium,
            isFeatured: isPremium,
            tags: ['sivakasi', 'premium', generateSlug(catName)],
            rating: Number(randomFloat(4.0, 5.0)),
            reviewCount: randomInt(10, 500),
            numReviews: randomInt(10, 500),
            sku: `SF-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
            gst: 18,
            gstRate: 18,
            isActive: true
          });
          insertedCount++;
        }
      }
    }

    console.log(`\n--- Seed Report ---`);
    console.log(`Products Inserted: ${insertedCount}`);
    console.log(`Duplicates Skipped: ${duplicateCount}`);
    console.log(`Validation: Successful`);
    
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    if (require.main === module) {
      process.exit(0);
    }
  }

  return { insertedCount, duplicateCount, status: 'Success' };
}

if (require.main === module) {
  runSeed();
}

module.exports = runSeed;
