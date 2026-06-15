const Product = require('../models/Product');

class ProductService {
  async getProducts(query) {
    const { category, search, sort, minPrice, maxPrice, page = 1, limit = 1000 } = query;
    let queryObj = {};

    if (category && category !== 'All') {
      queryObj.category = { $regex: new RegExp('^' + category + '$', 'i') };
    }

    if (search) {
      queryObj.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { effects: { $regex: search, $options: 'i' } }
      ];
    }

    if (minPrice || maxPrice) {
      queryObj.price = {};
      if (minPrice) queryObj.price.$gte = Number(minPrice);
      if (maxPrice) queryObj.price.$lte = Number(maxPrice);
    }

    let apiQuery = Product.find(queryObj);

    // Sorting
    if (sort === 'price-asc') {
      apiQuery = apiQuery.sort('price');
    } else if (sort === 'price-desc') {
      apiQuery = apiQuery.sort('-price');
    } else if (sort === 'rating') {
      apiQuery = apiQuery.sort('-rating');
    } else {
      apiQuery = apiQuery.sort('-createdAt');
    }

    const skip = (Number(page) - 1) * Number(limit);
    apiQuery = apiQuery.skip(skip).limit(Number(limit));

    const products = await apiQuery;
    const totalItems = await Product.countDocuments(queryObj);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      products,
      pagination: {
        totalItems,
        totalPages,
        currentPage: Number(page),
        hasNextPage: Number(page) < totalPages
      }
    };
  }

  async getTrendingProducts() {
    return await Product.find({ $or: [{ isTrending: true }, { isFeatured: true }] });
  }

  async getProductBySlug(slug) {
    return await Product.findOne({ slug });
  }

  async createProduct(data) {
    return await Product.create(data);
  }

  async updateProduct(id, data) {
    const product = await Product.findById(id);
    if (!product) return null;
    
    Object.assign(product, data);
    return await product.save();
  }

  async deleteProduct(id) {
    const product = await Product.findById(id);
    if (!product) return null;
    await product.deleteOne();
    return true;
  }
}

module.exports = new ProductService();
