const Category = require('../models/Category');
const Product = require('../models/Product');

// @desc    Get all categories with product count and thumbnail
// @route   GET /api/v1/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1 });
    
    const categoryImageMap = {
      'sparklers': 'https://images.unsplash.com/photo-1542385151-efd9000785a0?q=80&w=800&auto=format&fit=crop',
      'flower-pots': 'https://images.unsplash.com/photo-1516222338250-863216ce01ea?q=80&w=800&auto=format&fit=crop',
      'fancy-fountains': 'https://images.unsplash.com/photo-1481836173167-9d7e35760fc5?q=80&w=800&auto=format&fit=crop',
      'ground-items': 'https://placehold.co/600x400/222222/ff6200.png?text=SparkFest+Crackers',
      'aerial-comets': 'https://images.unsplash.com/photo-1498843053639-170ff2122f35?q=80&w=800&auto=format&fit=crop',
      'sound-crackers': 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop',
      'gift-boxes': 'https://images.unsplash.com/photo-1543661642-1b12b591b979?q=80&w=800&auto=format&fit=crop',
      'rockets': 'https://images.unsplash.com/photo-1531393699926-259e86ba00f1?q=80&w=800&auto=format&fit=crop',
      'fancy-novelties': 'https://images.unsplash.com/photo-1542289659-43cce0dfcf95?q=80&w=800&auto=format&fit=crop',
      'repeating-shots': 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?q=80&w=800&auto=format&fit=crop',
      'chotta-aerial': 'https://images.unsplash.com/photo-1514418659102-132d7331ebce?q=80&w=800&auto=format&fit=crop',
      'others': 'https://images.unsplash.com/photo-1512149177596-f817c7ef5d4c?q=80&w=800&auto=format&fit=crop'
    };

    const SubCategory = require('../models/SubCategory');
    const result = await Promise.all(categories.map(async (cat) => {
      const productCount = await Product.countDocuments({ categoryId: cat._id, isActive: true });
      const firstProduct = await Product.findOne({ categoryId: cat._id, isActive: true }).sort({ createdAt: -1 });
      const subCategories = await SubCategory.find({ categoryId: cat._id, isActive: true }).select('name');
      
      let image = cat.bannerImage || categoryImageMap[cat.slug] || null;
      if (!image && firstProduct) {
        image = firstProduct.image || (firstProduct.images && firstProduct.images[0]);
      }

      return {
        _id: cat._id,
        category: cat.name,
        slug: cat.slug,
        productCount,
        image,
        subCategories: subCategories.map(sub => sub.name)
      };
    }));
    
    // Filter out categories with 0 products unless all=true is requested
    const filteredResult = req.query.all === 'true' ? result : result.filter(c => c.productCount > 0);

    res.status(200).json({
      success: true,
      count: filteredResult.length,
      data: filteredResult
    });
  } catch (error) {
    next(error);
  }
};
