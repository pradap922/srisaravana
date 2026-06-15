const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Category = require('./models/Category');
const Product = require('./models/Product');

dotenv.config();

const data = `SPARKLERS
Product	Price
10 CM Electric Sparklers (10 Pcs)	₹60
10 CM Colour Sparklers (10 Pcs)	₹70
12 CM Electric Sparklers (10 Pcs)	₹100
12 CM Colour Sparklers (10 Pcs)	₹110
15 CM Electric Sparklers (10 Pcs)	₹165
15 CM Colour Sparklers (10 Pcs)	₹180
15 CM Green Sparklers (10 Pcs)	₹200
15 CM Red Sparklers (10 Pcs)	₹225
30 CM Electric Sparklers (5 Pcs)	₹165
30 CM Colour Sparklers (5 Pcs)	₹180
30 CM Green Sparklers (5 Pcs)	₹200
30 CM Red Sparklers (5 Pcs)	₹225
50 CM Electric Sparklers (5 Pcs)	₹750
50 CM Colour Sparklers (5 Pcs)	₹850
Rotating Sparklers	₹925
FLOWER POTS
Product	Price
Flower Pots Big (10 Pcs)	₹290
Flower Pots Special (10 Pcs)	₹375
Flower Pot Giant & Ashoka (10 Pcs)	₹500
Tri Colour Fountain (5 Pcs)	₹1,000
Flower Pots Deluxe (5 Pcs)	₹675
Colour Kotti (10 Pcs)	₹950
Mini Pearl (5 Pcs)	₹850
TIM TIM (5 Pcs)	₹1,000
GROUND CHAKKARAS
Product	Price
Ground Chakkaras Big (10 Pcs)	₹175
Ground Chakkaras Special (10 Pcs)	₹350
Ground Chakkaras Deluxe (10 Pcs)	₹500
TWINKLING STARS
Product	Price
1½" Twinkling Stars	₹100
4" Twinkling Stars	₹275
PEACOCK
Product	Price
Bada Peacock	₹1,900
Magical Peacock	₹700
COLOUR CANDLES
Product	Price
Water Falls Pencil	₹850
Rainbow Colour Smoke	₹850
Ben 10 Pencil / Ultra Pencil	₹325
Selfie Sticks	₹550
ONE SOUND CRACKERS
Product	Price
2¾" Kuruvi Crackers	₹35
3½" Lakshmi Crackers	₹65
4" Lakshmi Deluxe Crackers	₹150
4" Lakshmi Crackers (12 Ply)	₹170
4" Gold Lakshmi Crackers	₹185
BIJILI CRACKERS
Product	Price
Red Bijili (100 Pcs)	₹150
Bijili (100 Pcs)	₹155
ATOM BOMB
Product	Price
Atom Bomb Green	₹200
King of King	₹350
Classic Bomb Green & Dracer Bomb	₹425
Agni Mega Bomb	₹750
ROCKETS
Product	Price
Colour Rocket	₹255
Rocket Bomb	₹250
Lunik Rocket	₹600
Musical Rocket	₹575
KIDS CRACKERS
Product	Price
Photo Flash	₹325
Electric Stone	₹75
Fancy Butterfly	₹325
Siren	₹750
Kit Kat	₹125
Snake Egg	₹100
SKY SHOT COLOURS
Product	Price
7 Shot Colour	₹500
Twin Crack	₹775
Form Tree	₹775
Night King	₹775
Gold Boom	₹775
Silver World	₹775
1¾" Chotta Fancy	₹200
MEGA AERIAL FANCY
Product	Price
2½" Fancy 6 Design	₹500
3" PCS Fancy	₹1,250
3" Aerial Fancy	₹1,100
3½" Aerial Fancy	₹1,250
4" Nayagara Fall	₹1,500
4" Fancy (2 Ball)	₹2,050
12 Steps Fancy	₹3,000
MULTI COLOUR SHOT
Product	Price
12 Shots Rider	₹550
15 Shot Smok	₹2,050
30 Shot Multi Colour	₹2,000
60 Shot Multi Colour	₹4,000
120 Shot Multi Colour	₹7,750
240 Shot Multi Colour	₹15,000
GARLAND CRACKERS
Product	Price
1K Garland	₹1,000
2K Garland	₹2,000
5K Garland	₹5,000`;

const slugify = (text) => {
  return text.toString().toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

const runSeed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB. Starting seed...');

    const lines = data.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    let currentCategoryName = '';
    let currentCategoryId = null;
    let displayOrder = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line === 'Product\tPrice' || line === 'Product Price') continue;

      if (!line.includes('\t') && !line.includes('₹') && line.toUpperCase() === line) {
        currentCategoryName = line;
        
        let cat = await Category.findOne({ name: currentCategoryName });
        if (!cat) {
          cat = new Category({
            name: currentCategoryName,
            slug: slugify(currentCategoryName),
            displayOrder: displayOrder++,
            isActive: true
          });
          await cat.save();
          console.log(`Created Category: ${cat.name}`);
        }
        currentCategoryId = cat._id;
      } else {
        const parts = line.split('₹');
        if (parts.length === 2) {
          const name = parts[0].replace('\t', '').trim();
          const priceStr = parts[1].replace(/,/g, '').trim();
          const price = parseInt(priceStr, 10);

          if (name && !isNaN(price)) {
            const productSlug = slugify(name) + '-' + Math.random().toString(36).substring(2, 8);
            const prod = new Product({
              name,
              slug: productSlug,
              description: name + ' - Premium Quality ' + currentCategoryName,
              price: price,
              categoryId: currentCategoryId,
              category: currentCategoryName,
              stock: 100,
              image: '', 
              images: [],
              videoUrl: '',
              previewVideo: '',
              isActive: true,
              sku: 'SKU-' + productSlug.substring(0, 8) + '-' + Math.random().toString(36).substring(2, 6)
            });
            await prod.save();
            console.log(`Created Product: ${prod.name} - ₹${prod.price}`);
          }
        }
      }
    }

    console.log('✅ Seeding completed!');
    process.exit(0);

  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

runSeed();
