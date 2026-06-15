const mongoose = require('mongoose');
require('dotenv').config({ path: __dirname + '/../.env' });
const Product = require('../models/Product');
const Category = require('../models/Category');
const SubCategory = require('../models/SubCategory');

const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

const rules = [
  // Sound Crackers
  { main: "Sound Crackers", sub: "One Sound Crackers", match: ["one sound", "single sound", "kuruvi"] },
  { main: "Sound Crackers", sub: "Two Sound Crackers", match: ["two sound", "double sound"] },
  { main: "Sound Crackers", sub: "Bijili Crackers", match: ["bijili", "bijili crackers"] },
  { main: "Sound Crackers", sub: "Atom Bombs", match: ["bomb", "bullet", "hydro"] },
  
  // Ground Items
  { main: "Ground Items", sub: "Ground Chakkars", match: ["chakkar", "chakkars", "ground chakkar"] },
  { main: "Ground Items", sub: "Fancy Wheels", match: ["wheel", "sangu", "spinner", "whizzer"] },
  
  // Flower Pots
  { main: "Flower Pots", sub: "Small Flower Pots", match: ["flower pot small", "koti", "small pot"] },
  { main: "Flower Pots", sub: "Big Flower Pots", match: ["flower pot big", "ashoka", "big pot"] },
  { main: "Flower Pots", sub: "Deluxe Flower Pots", match: ["flower pot deluxe", "deluxe pot", "giant"] },
  { main: "Flower Pots", sub: "Colour Pots", match: ["color pot", "colour pot"] },
  
  // Rockets
  { main: "Rockets", sub: "Baby Rockets", match: ["baby rocket"] },
  { main: "Rockets", sub: "Colour Rockets", match: ["color rocket", "colour rocket"] },
  { main: "Rockets", sub: "Crackling Rockets", match: ["crackling rocket", "lunik"] },
  { main: "Rockets", sub: "Multi Sound Rockets", match: ["multi sound rocket", "rocket"] }, // fallback for rockets
  
  // Fancy Novelties
  { main: "Fancy Novelties", sub: "Magic Series", match: ["magic", "serpent", "snake", "whip"] },
  { main: "Fancy Novelties", sub: "Butterfly Series", match: ["butterfly", "drone"] },
  { main: "Fancy Novelties", sub: "Helicopter Series", match: ["helicopter", "copter"] },
  { main: "Fancy Novelties", sub: "Musical Series", match: ["musical", "siren"] },
  
  // Fancy Fountains
  { main: "Fancy Fountains", sub: "Peacock Series", match: ["peacock"] },
  { main: "Fancy Fountains", sub: "Aero Star Series", match: ["aero"] },
  { main: "Fancy Fountains", sub: "Sky Falls Series", match: ["sky fall", "fountain", "shower"] },
  
  // Chotta Aerial
  { main: "Chotta Aerial", sub: "Mini Shots", match: ["mini shot", "chotta", "pipe"] },
  { main: "Chotta Aerial", sub: "Multi Colour Shots", match: ["colour shot", "color shot"] },
  
  // Repeating Shots
  { main: "Repeating Shots", sub: "10 Shots", match: ["10 shot", "10 wala"] },
  { main: "Repeating Shots", sub: "12 Shots", match: ["12 shot", "12 wala"] },
  { main: "Repeating Shots", sub: "15 Shots", match: ["15 shot", "15 wala"] },
  { main: "Repeating Shots", sub: "25 Shots", match: ["25 shot", "25 wala"] },
  { main: "Repeating Shots", sub: "30 Shots", match: ["30 shot", "30 wala"] },
  { main: "Repeating Shots", sub: "60 Shots", match: ["60 shot", "60 wala"] },
  { main: "Repeating Shots", sub: "100 Shots", match: ["100 shot", "100 wala", "century"] },
  { main: "Repeating Shots", sub: "120 Shots", match: ["120 shot", "120 wala"] },
  { main: "Repeating Shots", sub: "240 Shots", match: ["240 shot", "240 wala"] },
  { main: "Repeating Shots", sub: "500 Shots", match: ["500 shot", "500 wala"] },
  { main: "Repeating Shots", sub: "Repeating Shots", match: ["shot", "wala", "repeating"] }, // fallback
  
  // Aerial Comets
  { main: "Aerial Comets", sub: "1.75 Inch", match: ["1.75 inch", "1.75\""] },
  { main: "Aerial Comets", sub: "2 Inch", match: ["2 inch", "2\""] },
  { main: "Aerial Comets", sub: "3 Inch", match: ["3 inch", "3\""] },
  { main: "Aerial Comets", sub: "4 Inch", match: ["4 inch", "4\""] },
  { main: "Aerial Comets", sub: "Comets", match: ["comet", "inch"] }, // fallback
  
  // Sparklers
  { main: "Sparklers", sub: "Electric Sparklers", match: ["electric sparkler", "electric"] },
  { main: "Sparklers", sub: "Colour Sparklers", match: ["color sparkler", "colour sparkler", "color", "colour"] },
  { main: "Sparklers", sub: "Pencil Sparklers", match: ["pencil"] },
  { main: "Sparklers", sub: "Twinkling Stars", match: ["twinkling star", "star"] },
  { main: "Sparklers", sub: "Kids Specials", match: ["kid", "sparkler"] }, // fallback
  
  // Gift Boxes
  { main: "Gift Boxes", sub: "Festival Packs", match: ["festival pack", "festival"] },
  { main: "Gift Boxes", sub: "Family Packs", match: ["family pack", "family", "box"] },
  { main: "Gift Boxes", sub: "Premium Packs", match: ["premium pack", "gift", "premium"] },
];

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

const categorize = async () => {
  await connectDB();
  
  const products = await Product.find({});
  let updatedCount = 0;
  
  // Cache categories
  const categoryCache = {};
  const subCategoryCache = {};

  for (const product of products) {
    let mainCategory = "Others";
    let subCategory = "Uncategorized";
    
    const searchString = `${product.name} ${product.category || ''} ${product.subCategory || ''}`.toLowerCase();
    
    for (const rule of rules) {
      if (rule.match.some(m => searchString.includes(m.toLowerCase()))) {
        mainCategory = rule.main;
        subCategory = rule.sub;
        break; // Match first, most specific rule
      }
    }
    
    // Ensure Category exists
    let catDoc = categoryCache[mainCategory];
    if (!catDoc) {
      catDoc = await Category.findOne({ name: mainCategory });
      if (!catDoc) {
        catDoc = await Category.create({ name: mainCategory, slug: slugify(mainCategory), displayOrder: Object.keys(categoryCache).length });
      }
      categoryCache[mainCategory] = catDoc;
    }
    
    // Ensure SubCategory exists
    let subCatDoc = subCategoryCache[subCategory];
    if (!subCatDoc) {
      subCatDoc = await SubCategory.findOne({ name: subCategory, categoryId: catDoc._id });
      if (!subCatDoc) {
        subCatDoc = await SubCategory.create({ name: subCategory, slug: slugify(subCategory), categoryId: catDoc._id });
      }
      subCategoryCache[subCategory] = subCatDoc;
    }
    
    // Update product
    product.category = mainCategory;
    product.subCategory = subCategory;
    product.categoryId = catDoc._id;
    product.subCategoryId = subCatDoc._id;
    
    await product.save();
    console.log(`Categorized: ${product.name} -> ${mainCategory} / ${subCategory}`);
    updatedCount++;
  }
  
  console.log(`\nSuccessfully categorized ${updatedCount} products.`);
  process.exit();
};

categorize();
