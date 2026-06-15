const Setting = require('../models/Setting');
const ApiResponse = require('../utils/apiResponse');

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await Setting.find({});
    return new ApiResponse(true, 'Settings fetched successfully', settings).send(res);
  } catch (error) {
    next(error);
  }
};

exports.updateSetting = async (req, res, next) => {
  try {
    const { key } = req.params;
    const { value, description } = req.body;
    
    let setting = await Setting.findOne({ key });
    
    if (setting) {
      setting.value = value;
      if (description) setting.description = description;
      await setting.save();
    } else {
      setting = await Setting.create({ key, value, description });
    }
    
    return new ApiResponse(true, 'Setting updated successfully', setting).send(res);
  } catch (error) {
    next(error);
  }
};

exports.updateUniversalVideo = async (req, res, next) => {
  try {
    const { videoUrl } = req.body;
    const Product = require('../models/Product');
    
    // Update all products
    const result = await Product.updateMany(
      {},
      { $set: { previewVideo: videoUrl } }
    );
    
    // Also save in settings for record
    let setting = await Setting.findOne({ key: 'universal_preview_video' });
    if (setting) {
      setting.value = videoUrl;
      await setting.save();
    } else {
      await Setting.create({ key: 'universal_preview_video', value: videoUrl, description: 'Universal hover video for all products' });
    }
    
    return new ApiResponse(true, `Successfully updated ${result.modifiedCount} products with new universal video.`, { modifiedCount: result.modifiedCount }).send(res);
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category, slug, image, subCategories } = req.body;
    const Category = require('../models/Category');
    const SubCategory = require('../models/SubCategory');

    // Update Category
    const updatedCat = await Category.findByIdAndUpdate(id, { name: category, slug, bannerImage: image }, { new: true });
    
    if (!updatedCat) {
      return new ApiResponse(false, 'Category not found', null, 404).send(res);
    }

    // Handle Subcategories
    if (subCategories && Array.isArray(subCategories)) {
      const existingSubs = await SubCategory.find({ categoryId: id });
      const toKeepSlugs = [];
      
      for (const subName of subCategories) {
        if (!subName.trim()) continue;
        const subSlug = subName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        toKeepSlugs.push(subSlug);
        
        const existing = existingSubs.find(s => s.slug === subSlug);
        if (!existing) {
          await SubCategory.create({
            name: subName,
            slug: subSlug,
            categoryId: id,
            isActive: true
          });
        } else {
           await SubCategory.findByIdAndUpdate(existing._id, { name: subName });
        }
      }
      
      const toDeleteIds = existingSubs.filter(s => !toKeepSlugs.includes(s.slug)).map(s => s._id);
      if (toDeleteIds.length > 0) {
        await SubCategory.deleteMany({ _id: { $in: toDeleteIds } });
      }
    }

    return new ApiResponse(true, 'Category updated successfully', updatedCat).send(res);
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { category, slug, image, subCategories } = req.body;
    const Category = require('../models/Category');
    const SubCategory = require('../models/SubCategory');

    const newCat = await Category.create({ name: category, slug, bannerImage: image, isActive: true, displayOrder: 99 });
    
    if (subCategories && Array.isArray(subCategories)) {
      for (const subName of subCategories) {
        if (!subName.trim()) continue;
        const subSlug = subName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await SubCategory.create({
          name: subName,
          slug: subSlug,
          categoryId: newCat._id,
          isActive: true
        });
      }
    }

    // Return format matches getCategories format so frontend can add it to list
    const resultCat = {
      _id: newCat._id,
      category: newCat.name,
      slug: newCat.slug,
      productCount: 0,
      image: newCat.bannerImage,
      subCategories: subCategories || []
    };

    return new ApiResponse(true, 'Category created successfully', resultCat).send(res);
  } catch (error) {
    next(error);
  }
};

