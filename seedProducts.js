const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load environment configurations
dotenv.config({ path: path.join(__dirname, '.env') });

const Product = require('./models/Product');
const connectDB = require('./config/db');

const PRODUCTS_DATA = [
  {
    name: 'Sivakasi Gold Volcano Fountain Cake',
    slug: 'gold-volcano-fountain-cake',
    description: 'Premium golden volcanic fountain with sparkling titanium crackle effects and long-lasting stage-style illumination. Sourced directly from Sivakasi certified safety labs.',
    price: 499,
    discountPrice: 299,
    category: 'Premium Show',
    stock: 50,
    isFeatured: true,
    isTrending: true,
    soundLevel: '60dB',
    lowSmokeLabel: true,
    sku: 'SF-GVC-01',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Titanium Crackle', 'Luminous Gold Fountain', 'Eco-Low Smoke', 'Sivakasi Verified'],
    safetyInstructions: 'Use outdoors on flat surfaces only. Keep children at a safe distance of 5 meters.',
    images: [
      'https://images.unsplash.com/photo-1531266752426-aad472b7bbf4?w=800&auto=format&fit=crop&q=80',
      'https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers',
      'https://images.unsplash.com/photo-1498855926480-d98e83099315?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Classic Neon Sky Rocket Pack (5pcs)',
    slug: 'neon-sky-rocket-pack',
    description: 'Multi-color sky rockets with neon burst effects designed for festival night displays. High altitude, spectacular floral rings, and stable wind trajectory.',
    price: 899,
    discountPrice: 649,
    category: 'Rocket Series',
    stock: 35,
    isFeatured: true,
    isTrending: true,
    soundLevel: '85dB',
    lowSmokeLabel: false,
    sku: 'SF-NSR-02',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Neon Emerald Ring', 'Sapphire Tail Burst', 'High Altitude Flight', 'Premium Visuals'],
    safetyInstructions: 'Launch outdoors using a stable, upright launching tube. Ensure overhead clearance.',
    images: [
      'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1533230898522-61396bc43519?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1467810563316-b54da58b3767?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Royal Golden Sparkler Kit (10pcs)',
    slug: 'royal-sparkler-kit',
    description: 'Child-friendly premium sparklers with colorful glowing trails and minimal smoke emission. Coated with specialized metal dust for stable, heat-insulated crackling.',
    price: 299,
    discountPrice: 199,
    category: 'Sparkler Collection',
    stock: 120,
    isFeatured: false,
    isTrending: false,
    soundLevel: '20dB',
    lowSmokeLabel: true,
    sku: 'SF-RSK-03',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Child-Friendly Trail', 'Heat Insulated Casings', 'Multi-color Glow', 'Low Odor emissions'],
    safetyInstructions: 'Hold at arm\'s length. Adult supervision required. Dispose in a bucket of water.',
    images: [
      'https://images.unsplash.com/photo-1507502707541-f369a3b1a102?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1547841243-eacb14453cd9?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Thunder Celebration Grand Combo',
    slug: 'thunder-celebration-combo',
    description: 'Large premium family celebration combo containing rockets, fountains, ground chakkars, sparklers, and premium aerial shots. The complete package for a glowing festive night.',
    price: 2499,
    discountPrice: 1799,
    category: 'Festival Combos',
    stock: 15,
    isFeatured: true,
    isTrending: true,
    soundLevel: '95dB',
    lowSmokeLabel: false,
    sku: 'SF-TCC-04',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['All-In-One Box', 'Diwali Grand Finale', 'High Noise Crackle', 'Ultimate Assortment'],
    safetyInstructions: 'Read safety labels on individual crackers before lighting. Keep fire extinguisher handy.',
    images: [
      'https://images.unsplash.com/photo-1531266752426-aad472b7bbf4?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1467810563316-b54da58b3767?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Emerald Spinner Ground Wheels (10pcs)',
    slug: 'emerald-spinner-wheels',
    description: 'Ground spinner fireworks producing emerald green circular spark effects. Spins rapidly on smooth surfaces, projecting a dazzling safety-compliant ring of neon lights.',
    price: 349,
    discountPrice: 249,
    category: 'Fancy Crackers',
    stock: 70,
    isFeatured: false,
    isTrending: true,
    soundLevel: '45dB',
    lowSmokeLabel: true,
    sku: 'SF-ESW-05',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Emerald Ring Spin', 'Silent Rapid Rotation', 'Glow Halo Trail', 'Smooth Ground Slide'],
    safetyInstructions: 'Place flat on smooth concrete. Do not light on grass or uneven ground.',
    images: [
      'https://images.unsplash.com/photo-1533230898522-61396bc43519?w=800&auto=format&fit=crop&q=80',
      'https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers',
      'https://images.unsplash.com/photo-1498855926480-d98e83099315?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Galaxy Premium 120 Shot Box',
    slug: 'galaxy-premium-shot-box',
    description: 'Professional-grade aerial display shot box delivering synchronized multi-color sky bursts. Features consecutive emerald stars, crackling gold comets, and a thunderous grand finale burst.',
    price: 1999,
    discountPrice: 1499,
    category: 'Premium Show',
    stock: 20,
    isFeatured: true,
    isTrending: true,
    soundLevel: '88dB',
    lowSmokeLabel: false,
    sku: 'SF-GSB-06',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['120 Rapid Shells', 'Gold Chrysanthemum Strobe', 'Whistling Comet Trail', 'Synchronized sky bursts'],
    safetyInstructions: 'Place on a firm, flat level surface outdoors. Secure with bricks on the side to prevent tipping.',
    images: [
      'https://images.unsplash.com/photo-1467810563316-b54da58b3767?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1533230898522-61396bc43519?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Crystal Sparkling Flower Pot Series',
    slug: 'crystal-flower-pot-series',
    description: 'Elegant flower pot fountains with crystal spark effects and safe family-friendly visuals. Emits a dense column of white-gold microstars reaching 8 feet high with low heat radiation.',
    price: 599,
    discountPrice: 399,
    category: 'Family Celebration',
    stock: 65,
    isFeatured: false,
    isTrending: false,
    soundLevel: '40dB',
    lowSmokeLabel: true,
    sku: 'SF-CFP-07',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Dense Crystal Microstars', '8-Foot Spark Fountain', 'Low Heat Casings', 'Safe Family Sparkler'],
    safetyInstructions: 'Place upright on flat ground. Light from the side using a sparkler or incense stick.',
    images: [
      'https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers',
      'https://images.unsplash.com/photo-1531266752426-aad472b7bbf4?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507502707541-f369a3b1a102?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Diwali Mega Family Gift Box',
    slug: 'diwali-mega-family-pack',
    description: 'Luxury premium Diwali gift collection featuring safety-screened fireworks for large family celebrations. Contains classic flower pots, whistling rockets, spinning ground wheels, and safe sparklers.',
    price: 4999,
    discountPrice: 3599,
    category: 'Deluxe Gift Boxes',
    stock: 10,
    isFeatured: true,
    isTrending: true,
    soundLevel: '90dB',
    lowSmokeLabel: false,
    sku: 'SF-MFP-08',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Elegant Gift Presentation', 'Premium Sivakasi Assortment', 'Complete Festival Pack', 'Safety Goggles Included'],
    safetyInstructions: 'Ideal for group celebrations. Store in a cool, dry place away from any open flame or sparks.',
    images: [
      'https://images.unsplash.com/photo-1467810563316-b54da58b3767?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1531266752426-aad472b7bbf4?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Kids Joy Spark Safe Box',
    slug: 'kids-joy-cracker-box',
    description: 'Safe and colorful kids celebration box with low-noise visual fireworks. Includes neon sparklers, color fountains, ground flash wheels, and colorful magic pop-pops.',
    price: 399,
    discountPrice: 249,
    category: 'Kids Collection',
    stock: 90,
    isFeatured: false,
    isTrending: false,
    soundLevel: '25dB',
    lowSmokeLabel: true,
    sku: 'SF-KJC-09',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Extremely Low Decibel', 'Multi-color Visual Glow', 'Safety Certified', 'Incense lighter included'],
    safetyInstructions: 'Designed for children above 5 years. Always monitor under active parental supervision.',
    images: [
      'https://images.unsplash.com/photo-1507502707541-f369a3b1a102?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1547841243-eacb14453cd9?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800&auto=format&fit=crop&q=80'
    ]
  },
  {
    name: 'Eco Spark Green Night Collection',
    slug: 'eco-spark-night-collection',
    description: 'Eco-conscious low-smoke green fireworks designed for environmentally safer celebrations. Formulated using barium-free mineral compounds reducing smoke emissions by up to 50%.',
    price: 799,
    discountPrice: 549,
    category: 'Eco Friendly',
    stock: 40,
    isFeatured: true,
    isTrending: true,
    soundLevel: '35dB',
    lowSmokeLabel: true,
    sku: 'SF-ENC-10',
    gstRate: 18,
    rating: 0,
    numReviews: 0,
    effects: ['Barium-Free Formulation', '50% Reduced Smoke', 'Eco-Green Glow', 'Safe Flame Casings'],
    safetyInstructions: 'Suitable for dense urban areas. Always light outdoors on dry smooth ground.',
    images: [
      'https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers',
      'https://images.unsplash.com/photo-1507502707541-f369a3b1a102?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1531266752426-aad472b7bbf4?w=800&auto=format&fit=crop&q=80'
    ]
  }
];

const seedDatabase = async () => {
  try {
    // Connect to database
    await connectDB();
    console.log('[SEED] Connected to MongoDB database successfully.');

    // Clear existing products
    console.log('[SEED] Clearing existing products collection...');
    await Product.deleteMany({});
    console.log('[SEED] Collection cleared.');

    // Bulk Insert
    console.log('[SEED] Seeding 10 premium cracker products...');
    const inserted = await Product.insertMany(PRODUCTS_DATA);
    console.log(`[SEED] Successfully seeded ${inserted.length} premium products into the database!`);

    mongoose.connection.close();
    console.log('[SEED] Database connection safely closed. Ready for production! 🚀');
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Fatal seeding error:', err);
    process.exit(1);
  }
};

// Trigger seeding
seedDatabase();
