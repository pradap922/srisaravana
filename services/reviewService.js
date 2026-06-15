const Review = require('../models/Review');
const Product = require('../models/Product');

class ReviewService {
  async addReview(productId, userId, name, rating, comment) {
    const product = await Product.findById(productId);
    if (!product) throw new Error('Product not found');

    const alreadyReviewed = await Review.findOne({ product: productId, user: userId });
    if (alreadyReviewed) {
      throw new Error('Product already reviewed by this user');
    }

    const review = await Review.create({
      product: productId,
      user: userId,
      name,
      rating: Number(rating),
      comment
    });

    const reviews = await Review.find({ product: productId });
    const numReviews = reviews.length;
    const avgRating = reviews.reduce((acc, item) => item.rating + acc, 0) / numReviews;

    product.numReviews = numReviews;
    product.rating = avgRating;
    await product.save();

    return review;
  }
}

module.exports = new ReviewService();
