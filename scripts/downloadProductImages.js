const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Helper to slugify product names for filenames
const slugify = (text) => {
  if (!text) return `img-${Date.now()}`;
  return text.toString().toLowerCase()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start of text
    .replace(/-+$/, '');            // Trim - from end of text
};

// Ensure directories exist
const FRONTEND_PUBLIC_DIR = path.join(__dirname, '../../frontend/public/images/products');
const REPORTS_DIR = path.join(__dirname, '../reports');

if (!fs.existsSync(FRONTEND_PUBLIC_DIR)) {
  fs.mkdirSync(FRONTEND_PUBLIC_DIR, { recursive: true });
}
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

// Promisified Download Function with Retries
const downloadImage = (url, destPath, retries = 3) => {
  return new Promise((resolve, reject) => {
    if (!url || typeof url !== 'string' || !url.startsWith('http')) {
      return reject(new Error('Invalid URL'));
    }

    const client = url.startsWith('https') ? https : http;
    
    const request = client.get(url, (response) => {
      // Handle redirects
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        request.destroy();
        return downloadImage(response.headers.location, destPath, retries).then(resolve).catch(reject);
      }

      if (response.statusCode !== 200) {
        request.destroy();
        if (retries > 0) {
          console.log(`[Retry] ${url} - Status ${response.statusCode}. Retries left: ${retries - 1}`);
          return downloadImage(url, destPath, retries - 1).then(resolve).catch(reject);
        }
        return reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
      }

      const file = fs.createWriteStream(destPath);
      response.pipe(file);

      file.on('finish', () => {
        file.close();
        resolve(destPath);
      });

      file.on('error', (err) => {
        fs.unlink(destPath, () => {});
        if (retries > 0) {
          console.log(`[Retry] ${url} - File Error. Retries left: ${retries - 1}`);
          return downloadImage(url, destPath, retries - 1).then(resolve).catch(reject);
        }
        reject(err);
      });
    });

    request.on('error', (err) => {
      if (retries > 0) {
        console.log(`[Retry] ${url} - Network Error. Retries left: ${retries - 1}`);
        return downloadImage(url, destPath, retries - 1).then(resolve).catch(reject);
      }
      reject(err);
    });

    // Set timeout
    request.setTimeout(15000, () => {
      request.destroy();
      if (retries > 0) {
        console.log(`[Retry] ${url} - Timeout. Retries left: ${retries - 1}`);
        return downloadImage(url, destPath, retries - 1).then(resolve).catch(reject);
      }
      reject(new Error('Request Timeout'));
    });
  });
};

// Minimal manual CSV parser since we cannot rely on external npm modules being installed (like csv-parser)
const parseCSV = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  if (lines.length === 0) return [];
  
  // Quick hacky CSV parsing (does not handle commas inside quotes perfectly, but sufficient for basic product lists)
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    // Regex to split by comma outside quotes
    const rowRaw = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
    const row = rowRaw.map(v => v.trim().replace(/^"|"$/g, ''));
    
    const obj = {};
    headers.forEach((header, index) => {
      obj[header] = row[index] || '';
    });
    data.push(obj);
  }
  return data;
};

const run = async () => {
  const csvPath = process.argv[2];
  if (!csvPath || !fs.existsSync(csvPath)) {
    console.error('❌ Error: Please provide a valid path to the CSV file.');
    console.error('Usage: node downloadProductImages.js <path-to-csv>');
    process.exit(1);
  }

  console.log(`Loading CSV from: ${csvPath}`);
  const products = parseCSV(csvPath);
  console.log(`Found ${products.length} rows in CSV.\n`);

  let totalUrls = 0;
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  const failedList = []; // Array to store failed entries

  // Sequential processing to respect server limits
  for (const row of products) {
    const name = row['name'] || row['Name'] || row['Title'] || row['title'] || `product-${Date.now()}`;
    const baseSlug = slugify(name);
    
    // Extract candidate URLs
    const urlCandidates = [row['image'], row['imageUrl'], row['image2']].filter(Boolean);
    
    for (let i = 0; i < urlCandidates.length; i++) {
      const url = urlCandidates[i];
      if (!url.startsWith('http')) continue;
      
      totalUrls++;
      
      try {
        // Try to infer extension, default to .jpg
        const extMatch = url.match(/\.(jpg|jpeg|png|webp|gif)/i);
        const ext = extMatch ? extMatch[0].toLowerCase() : '.jpg';
        
        // Append index if multiple images for same product
        const suffix = i === 0 ? '' : `-${i + 1}`;
        const fileName = `${baseSlug}${suffix}${ext}`;
        const destPath = path.join(FRONTEND_PUBLIC_DIR, fileName);

        if (fs.existsSync(destPath)) {
          console.log(`⏩ Skipped (exists): ${fileName}`);
          skipped++;
          continue;
        }

        console.log(`⬇️ Downloading: ${url} -> ${fileName}`);
        await downloadImage(url, destPath, 3);
        console.log(`✅ Success: ${fileName}`);
        downloaded++;
        
      } catch (err) {
        console.error(`❌ Failed: ${url} - ${err.message}`);
        failed++;
        failedList.push({ name, url, error: err.message });
      }
    }
  }

  // Generate Reports
  const reportPath = path.join(REPORTS_DIR, 'download-report.json');
  const failedCsvPath = path.join(REPORTS_DIR, 'failed-images.csv');

  const report = {
    timestamp: new Date().toISOString(),
    totalUrls,
    downloaded,
    skipped,
    failed
  };
  
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  if (failedList.length > 0) {
    const csvContent = ['Product Name,URL,Error Message'].concat(
      failedList.map(f => `"${f.name}","${f.url}","${f.error}"`)
    ).join('\n');
    fs.writeFileSync(failedCsvPath, csvContent);
  } else {
    // Overwrite with empty if there was an old file
    fs.writeFileSync(failedCsvPath, 'Product Name,URL,Error Message\n');
  }

  // Terminal Summary
  console.log('\n========================================');
  console.log('   IMAGES DOWNLOAD SUMMARY REPORT');
  console.log('========================================');
  console.log(`📁 Target Dir: public/images/products/`);
  console.log(`\n📊 Total URLs    : ${totalUrls}`);
  console.log(`✅ Downloaded    : ${downloaded}`);
  console.log(`⏩ Skipped       : ${skipped}`);
  console.log(`❌ Failed        : ${failed}`);
  console.log('\n========================================');
  console.log(`📄 JSON Report   : backend/reports/download-report.json`);
  if (failed > 0) {
    console.log(`📄 Failed List   : backend/reports/failed-images.csv`);
  }
  
  process.exit(0);
};

run();
