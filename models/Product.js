const mongoose = require('mongoose');



const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  shortDescription: { type: String },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  originalPrice: { type: Number },
  discountPrice: { type: Number }, // Keep for backward compatibility
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  subCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'SubCategory' },
  category: { type: String, required: true },
  subCategory: { type: String },
  stock: { type: Number, required: true, default: 0 },
  image: { type: String }, // Single image URL as requested
  images: [{ type: String }], // Array for backward compatibility
  videoUrl: { type: String },
  previewVideo: { type: String },
  soundUrl: { type: String },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 }, // For backward compatibility
  featured: { type: Boolean, default: false },
  isTrending: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false }, // For backward compatibility
  tags: [{ type: String }],
  effects: [{ type: String }],
  safetyInstructions: { type: String, default: 'Light outdoors on dry ground from safe distance.' },
  lowSmokeLabel: { type: Boolean, default: true },
  soundLevel: { type: String, default: '120dB' },
  sku: { type: String, unique: true, sparse: true },
  gst: { type: Number, default: 18 },
  gstRate: { type: Number, default: 18 }, // Backward compatibility
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

ProductSchema.index({ category: 1 });
ProductSchema.index({ isFeatured: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ name: 'text', description: 'text', effects: 'text' }); // For text search

module.exports = mongoose.model('Product', ProductSchema);
