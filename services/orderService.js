const mongoose = require('mongoose');
const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const Razorpay = require('razorpay');

class OrderService {
  async calculateCost(orderItems, couponCode) {
    let itemsPrice = 0;
    let gstPrice = 0;
    const sanitizedItems = [];
    
    for (const item of orderItems) {
      let prod = null;
      if (mongoose.Types.ObjectId.isValid(item.product)) {
        prod = await Product.findById(item.product);
      }
      
      if (!prod) {
        const Setting = require('../models/Setting');
        const offerSetting = await Setting.findOne({ key: 'festival_offer' });
        if (offerSetting && offerSetting.value) {
          const offers = Array.isArray(offerSetting.value) ? offerSetting.value : [offerSetting.value];
          const offer = offers.find(o => o.id === item.product || o.id === parseInt(item.product) || item.product === 'special_combo_1');
          if (offer) {
            prod = {
               _id: item.product,
               name: offer.comboTitle || 'Special Combo Box',
               discountPrice: parseInt(offer.comboPrice) || 2999,
               price: parseInt(offer.comboOldPrice || offer.comboPrice) || 2999,
               images: ['/images/offer-badge.png']
            };
          }
        }
      }

      if (!prod) throw new Error(`Product ${item.product} not found`);
      
      const baseProductPrice = prod.discountPrice || prod.price;
      const itemTotal = baseProductPrice * item.qty;
      itemsPrice += itemTotal;
      
      const itemGst = itemTotal * 0.18;
      gstPrice += itemGst;
      
      sanitizedItems.push({
        ...item,
        name: prod.name,
        price: baseProductPrice,
        gstAmount: itemGst,
        image: item.image || (prod.images && prod.images.length > 0 ? prod.images[0] : '/placeholder-image.png')
      });
    }

    let discountPrice = 0;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (coupon) {
        if (coupon.discountType === 'Percentage') {
          discountPrice = itemsPrice * (coupon.discountValue / 100);
        } else {
          discountPrice = coupon.discountValue;
        }
        if (itemsPrice < coupon.minOrderValue) discountPrice = 0;
      }
    }

    const shippingPrice = itemsPrice > 1500 ? 0 : 150;
    const totalPrice = itemsPrice + gstPrice + shippingPrice - discountPrice;

    return {
      itemsPrice: Math.round(itemsPrice * 100) / 100,
      gstPrice: Math.round(gstPrice * 100) / 100,
      shippingPrice,
      discountPrice: Math.round(discountPrice * 100) / 100,
      totalPrice: Math.round(totalPrice * 100) / 100,
      sanitizedItems
    };
  }

  async createOrder(userId, data) {
    const { orderItems, shippingAddress, couponCode, paymentMethod } = data;
    const { itemsPrice, gstPrice, shippingPrice, discountPrice, totalPrice, sanitizedItems } = await this.calculateCost(orderItems, couponCode);

    // Purchase Limit Validation
    const user = await User.findById(userId);
    const state = (shippingAddress?.state || user?.state || '').toLowerCase();
    const isTN = state === 'tamil nadu' || state === 'tamilnadu' || state === 'tn';

    if (isTN && totalPrice < 3000) {
      throw new Error('Tamil Nadu customers require a minimum purchase of ₹3000.');
    }
    if (!isTN && totalPrice < 5000) {
      throw new Error('Other state customers require a minimum purchase of ₹5000.');
    }

    const isCod = paymentMethod === 'COD';
    let razorpayOrderId = null;

    if (!isCod) {
      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_SECRET) {
        throw new Error('Razorpay keys not configured in environment');
      }

      const instance = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_SECRET,
      });

      const options = {
        amount: Math.round(totalPrice * 100), // amount in the smallest currency unit
        currency: "INR",
        receipt: `receipt_${Date.now()}`
      };

      const razorpayOrder = await instance.orders.create(options);
      razorpayOrderId = razorpayOrder.id;
    } else {
      razorpayOrderId = 'cod_' + Date.now();
    }

    const order = await Order.create({
      user: userId,
      orderItems: sanitizedItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'Razorpay',
      itemsPrice,
      gstPrice,
      shippingPrice,
      discountPrice,
      totalPrice,
      status: isCod ? 'Processing' : 'Pending',
      paymentResult: {
        id: razorpayOrderId,
        status: isCod ? 'cod_pending' : 'created'
      }
    });

    if (isCod) {
      for (const item of order.orderItems) {
        if (mongoose.Types.ObjectId.isValid(item.product)) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: -item.qty }
          });
        }
      }
    }

    try {
      const Notification = require('../models/Notification');
      const { getIO } = require('../utils/socket');
      
      const customerName = user ? user.name : 'Customer';
      
      const newNotif = await Notification.create({
        type: 'NEW_ORDER_CREATED',
        title: 'New Order Received',
        message: `Order ${order._id} placed by ${customerName} for ₹${totalPrice}.`
      });
      
      const io = getIO();
      if (io) {
        io.emit('notification', {
          type: 'NEW_ORDER_CREATED',
          orderId: order._id,
          customerName,
          totalAmount: totalPrice,
          timestamp: new Date().toISOString(),
          notificationId: newNotif._id,
          _id: newNotif._id,
          title: newNotif.title,
          message: newNotif.message,
          isRead: false
        });
      }
    } catch (err) {
      console.error('Socket Notification Error:', err.message);
    }

    // Deduct stock immediately for COD orders since they bypass verifyPayment
    if (isCod) {
      for (const item of sanitizedItems) {
        if (mongoose.Types.ObjectId.isValid(item.product)) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: -item.qty }
          });
        }
      }
    }

    return {
      order,
      razorpayOrder: isCod ? null : {
        id: razorpayOrderId,
        amount: Math.round(totalPrice * 100),
        currency: 'INR'
      }
    };
  }

  async verifyPayment(orderId, razorpayPaymentId, razorpaySignature) {
    if (!process.env.RAZORPAY_SECRET) {
      throw new Error('RAZORPAY_SECRET is missing in environment variables');
    }
    const secret = process.env.RAZORPAY_SECRET;
    
    const order = await Order.findById(orderId);
    if (!order) throw new Error('Order not found');

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(order.paymentResult.id + "|" + razorpayPaymentId)
      .digest('hex');

    if (expectedSignature !== razorpaySignature && process.env.NODE_ENV === 'production') {
       throw new Error('Invalid payment signature');
    }

    // Atomic Transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      order.isPaid = true;
      order.paidAt = Date.now();
      order.status = 'Processing';
      order.paymentResult = {
        id: razorpayPaymentId,
        status: 'success',
        signature: razorpaySignature
      };
      await order.save({ session });

      for (const item of order.orderItems) {
        if (mongoose.Types.ObjectId.isValid(item.product)) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: -item.qty }
          }, { session });
        }
      }

      await session.commitTransaction();
      session.endSession();
      return order;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  }

  async getMyOrders(userId, page = 1, limit = 10) {
    const skip = (Number(page) - 1) * Number(limit);
    const orders = await Order.find({ user: userId }).sort('-createdAt').skip(skip).limit(Number(limit));
    const totalItems = await Order.countDocuments({ user: userId });
    return { orders, totalItems, totalPages: Math.ceil(totalItems / limit), currentPage: Number(page) };
  }

  async getOrders(page = 1, limit = 10) {
    const skip = (Number(page) - 1) * Number(limit);
    const orders = await Order.find({}).populate('user', 'name email').sort('-createdAt').skip(skip).limit(Number(limit));
    const totalItems = await Order.countDocuments({});
    return { orders, totalItems, totalPages: Math.ceil(totalItems / limit), currentPage: Number(page) };
  }

  async updateOrderStatus(id, status, trackingNumber) {
    const order = await Order.findById(id);
    if (!order) throw new Error('Order not found');
    order.status = status;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    return await order.save();
  }

  async cancelOrder(orderId, userId) {
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) throw new Error('Order not found');
    if (order.status === 'Cancelled') throw new Error('Order is already cancelled');
    
    // Only allow cancellation if it's Pending or Processing
    if (!['Pending', 'Processing'].includes(order.status)) {
      throw new Error(`Cannot cancel order in ${order.status} status`);
    }

    order.status = 'Cancelled';
    await order.save();

    // Restock items
    for (const item of order.orderItems) {
      if (mongoose.Types.ObjectId.isValid(item.product)) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.qty }
        });
      }
    }

    return order;
  }
}

module.exports = new OrderService();
