const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const sharp = require('sharp');
require('dotenv').config({ path: __dirname + '/../.env' });

const Product = require('../models/Product');

// Configure Directories
const FRONTEND_PUBLIC_DIR = path.join(__dirname, '../../frontend/public/images/products');
const REPORTS_DIR = path.join(__dirname, '../reports');

if (!fs.existsSync(FRONTEND_PUBLIC_DIR)) {
  fs.mkdirSync(FRONTEND_PUBLIC_DIR, { recursive: true });
}
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

// Helper: Slugify product name
const slugify = (text) => {
  if (!text) return `img-${Date.now()}`;
  return text.toString().toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

// Connect to DB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/crackers', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('📦 MongoDB Connected...');
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err);
    process.exit(1);
  }
};

// Download Image into a Buffer
const downloadImageBuffer = (url, retries = 2) => {
  return new Promise((resolve, reject) => {
    if (!url || typeof url !== 'string' || !url.startsWith('http')) {
      return reject(new Error('Invalid URL format'));
    }

    const client = url.startsWith('https') ? https : http;
    
    const request = client.get(url, (response) => {
      // Handle redirects
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        request.destroy();
        return downloadImageBuffer(response.headers.location, retries).then(resolve).catch(reject);
      }

      if (response.statusCode !== 200) {
        request.destroy();
        if (retries > 0) {
          return downloadImageBuffer(url, retries - 1).then(resolve).catch(reject);
        }
        return reject(new Error(`HTTP ${response.statusCode}`));
      }

      const data = [];
      response.on('data', (chunk) => data.push(chunk));
      response.on('end', () => resolve(Buffer.concat(data)));
      
      response.on('error', (err) => {
        if (retries > 0) return downloadImageBuffer(url, retries - 1).then(resolve).catch(reject);
        reject(err);
      });
    });

    request.on('error', (err) => {
      if (retries > 0) return downloadImageBuffer(url, retries - 1).then(resolve).catch(reject);
      reject(err);
    });

    request.setTimeout(10000, () => {
      request.destroy();
      if (retries > 0) return downloadImageBuffer(url, retries - 1).then(resolve).catch(reject);
      reject(new Error('Timeout'));
    });
  });
};

const run = async () => {
  await connectDB();

  console.log('🔍 Fetching all products from MongoDB...');
  const products = await Product.find({});
  console.log(`Found ${products.length} products to process.\n`);

  let validImages = 0;
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  const missingImages = [];

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    const nameSlug = slugify(product.name);
    
    console.log(`\n[${i + 1}/${products.length}] Processing: ${product.name}`);

    // Gather candidate URLs
    let candidates = [
      product.image,
      product.imageUrl,
      product.image2,
      ...(Array.isArray(product.images) ? product.images : [])
    ];
    
    // Filter and unique
    candidates = [...new Set(candidates)]
      .filter(url => url && typeof url === 'string' && url.startsWith('http'));

    if (candidates.length === 0) {
      console.log(`⚠️ No valid external HTTP URLs found for product.`);
      
      // If it already has a local path, count as valid
      if (product.image && product.image.startsWith('/images/products/')) {
        console.log(`✅ Already localized.`);
        validImages++;
        skipped++;
      } else {
        missingImages.push({ name: product.name, id: product._id, url: 'NO_URL' });
        failed++;
      }
      continue;
    }

    const fileName = `${nameSlug}.jpg`;
    const destPath = path.join(FRONTEND_PUBLIC_DIR, fileName);
    const localUrlPath = `/images/products/${fileName}`;

    let success = false;

    // Skip download if local file already exists
    if (fs.existsSync(destPath)) {
      console.log(`⏩ File already exists locally: ${fileName}`);
      success = true;
      skipped++;
    } else {
      // Try downloading candidates until one works
      for (const url of candidates) {
        console.log(`   ⬇️ Downloading: ${url}`);
        try {
          const buffer = await downloadImageBuffer(url);
          
          // Optimize image for web performance using Sharp
          await sharp(buffer)
            .resize({ width: 1000, withoutEnlargement: true }) // Max width 1000px
            .jpeg({ quality: 85, progressive: true }) // Web optimized JPEG
            .toFile(destPath);

          console.log(`   ✨ Saved & Optimized: ${fileName}`);
          success = true;
          downloaded++;
          break; // Stop trying candidates if one succeeds
        } catch (err) {
          console.log(`   ❌ Failed URL: ${url} (${err.message})`);
        }
      }
    }

    if (success) {
      validImages++;
      // Update MongoDB Product
      let updated = false;
      
      if (product.image !== localUrlPath) {
        product.image = localUrlPath;
        updated = true;
      }
      
      // Also update images array to prevent mixing external with local
      if (!product.images || product.images.length === 0 || product.images[0] !== localUrlPath) {
        product.images = [localUrlPath];
        updated = true;
      }
      
      if (updated) {
        await product.save();
        console.log(`   📝 MongoDB record updated to local path: ${localUrlPath}`);
      }
    } else {
      console.log(`   🚨 All URL candidates failed for: ${product.name}`);
      missingImages.push({ name: product.name, id: product._id, url: candidates[0] || 'Unknown' });
      failed++;
    }
  }

  // Generate Reports
  const reportPath = path.join(REPORTS_DIR, 'download-report.json');
  const missingCsvPath = path.join(REPORTS_DIR, 'missing-images.csv');

  const report = {
    timestamp: new Date().toISOString(),
    totalProducts: products.length,
    validImages,
    downloaded,
    skipped,
    failed
  };
  
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  if (missingImages.length > 0) {
    const csvContent = ['Product Name,Product ID,Attempted URL'].concat(
      missingImages.map(m => `"${m.name}","${m.id}","${m.url}"`)
    ).join('\n');
    fs.writeFileSync(missingCsvPath, csvContent);
  } else {
    fs.writeFileSync(missingCsvPath, 'Product Name,Product ID,Attempted URL\n');
  }

  console.log('\n========================================');
  console.log('   IMAGE RECOVERY & LOCALIZATION COMPLETE');
  console.log('========================================');
  console.log(`📊 Total Products : ${products.length}`);
  console.log(`✅ Valid Localized: ${validImages}`);
  console.log(`📥 Downloaded     : ${downloaded}`);
  console.log(`⏩ Skipped        : ${skipped}`);
  console.log(`❌ Failed (404)   : ${failed}`);
  console.log('========================================');
  console.log(`📄 JSON Report    : backend/reports/download-report.json`);
  if (failed > 0) console.log(`📄 Missing Images : backend/reports/missing-images.csv`);
  
  process.exit(0);
};

run();
