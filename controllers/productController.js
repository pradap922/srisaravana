const productService = require('../services/productService');
const reviewService = require('../services/reviewService');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/apiResponse');
const csv = require('csv-parser');
const stream = require('stream');
const Product = require('../models/Product');
exports.getProducts = catchAsync(async (req, res) => {
  const result = await productService.getProducts(req.query);
  return new ApiResponse(true, 'Products fetched', result).send(res);
});

exports.getTrendingProducts = catchAsync(async (req, res) => {
  const products = await productService.getTrendingProducts();
  return new ApiResponse(true, 'Trending products fetched', { products }).send(res);
});

exports.getProductBySlug = catchAsync(async (req, res) => {
  const product = await productService.getProductBySlug(req.params.slug);
  if (!product) return new ApiResponse(false, 'Product not found', null, 404).send(res);
  return new ApiResponse(true, 'Product fetched', { product }).send(res);
});

exports.createProduct = catchAsync(async (req, res) => {
  console.log('6. Backend Controller - createProduct req.body.image length:', req.body.image?.length);
  console.log('6. Backend Controller - createProduct req.body.images count:', req.body.images?.length);
  const product = await productService.createProduct(req.body);
  return new ApiResponse(true, 'Product created', { product }, 201).send(res);
});

exports.updateProduct = catchAsync(async (req, res) => {
  console.log('6. Backend Controller - updateProduct req.body.image length:', req.body.image?.length);
  const product = await productService.updateProduct(req.params.id, req.body);
  if (!product) return new ApiResponse(false, 'Product not found', null, 404).send(res);
  return new ApiResponse(true, 'Product updated', { product }).send(res);
});

exports.deleteProduct = catchAsync(async (req, res) => {
  const success = await productService.deleteProduct(req.params.id);
  if (!success) return new ApiResponse(false, 'Product not found', null, 404).send(res);
  return new ApiResponse(true, 'Product removed').send(res);
});

exports.createProductReview = catchAsync(async (req, res) => {
  const review = await reviewService.addReview(req.params.id, req.user._id, req.user.name, req.body.rating, req.body.comment);
  return new ApiResponse(true, 'Review added', { review }, 201).send(res);
});

exports.importProducts = catchAsync(async (req, res) => {
  if (!req.file) {
    return new ApiResponse(false, 'No CSV file uploaded', null, 400).send(res);
  }

  const results = [];
  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  const bufferStream = new stream.PassThrough();
  bufferStream.end(req.file.buffer);

  bufferStream
    .pipe(csv())
    .on('data', (data) => results.push(data))
    .on('end', async () => {
      try {
        for (const row of results) {
          if (!row.product_name) {
            skippedCount++;
            continue;
          }

          const name = row.product_name.trim();
          if (!name) {
            skippedCount++;
            continue;
          }

          const originalPrice = row.actual_price ? parseFloat(row.actual_price) : 0;
          const price = row.amount ? parseFloat(row.amount) : 0;
          const image = row.image2 ? row.image2.trim() : '';

          const existingProduct = await Product.findOne({ name });

          if (existingProduct) {
            existingProduct.price = price || existingProduct.price;
            existingProduct.originalPrice = originalPrice || existingProduct.originalPrice;
            if (image) existingProduct.image = image;
            
            await existingProduct.save();
            updatedCount++;
          } else {
            const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
            // Create a unique slug
            const uniqueSuffix = Math.floor(Math.random() * 10000).toString();
            const slug = `${baseSlug}-${uniqueSuffix}`;
            
            await Product.create({
              name,
              slug,
              description: `Premium quality ${name}`,
              price: price || 0,
              originalPrice: originalPrice || price || 0,
              image,
              category: 'General', // Default category
              stock: 100 // Default stock
            });
            importedCount++;
          }
        }

        return new ApiResponse(true, 'Products imported successfully', {
          importedCount,
          updatedCount,
          skippedCount
        }).send(res);
      } catch (error) {
        console.error('Import Error:', error);
        return new ApiResponse(false, 'Error importing data to database', error.message, 500).send(res);
      }
    })
    .on('error', (error) => {
      return new ApiResponse(false, 'Error parsing CSV', error.message, 500).send(res);
    });
});
