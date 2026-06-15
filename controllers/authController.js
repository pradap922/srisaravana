const authService = require('../services/authService');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/apiResponse');

// @desc    Get user profile
// @route   GET /api/auth/me
const getUserProfile = catchAsync(async (req, res) => {
  if (req.user) {
    const userObj = { ...req.user._doc };
    delete userObj.password;
    return new ApiResponse(true, 'Profile fetched', userObj).send(res);
  }
  return new ApiResponse(false, 'User not found', null, 404).send(res);
});

// @desc    Register new customer
// @route   POST /api/v1/auth/customer/register
const registerCustomer = catchAsync(async (req, res) => {
  const { name, mobileNumber, password, state, district, address, pincode } = req.body;
  if (!name || !mobileNumber || !password || !state || !district || !address || !pincode) {
    return new ApiResponse(false, 'Please provide all required fields.', null, 400).send(res);
  }
  
  if (password.length < 8) {
    return new ApiResponse(false, 'Password must be at least 8 characters long.', null, 400).send(res);
  }

  if (mobileNumber.length !== 10) {
    return new ApiResponse(false, 'Mobile number must be exactly 10 digits.', null, 400).send(res);
  }

  const user = await authService.registerCustomer(req.body);
  return new ApiResponse(true, 'Registration successful', user).send(res);
});

// @desc    Login customer
// @route   POST /api/v1/auth/customer/login
const loginCustomer = catchAsync(async (req, res) => {
  const { mobileNumber, password } = req.body;
  if (!mobileNumber || !password) {
    return new ApiResponse(false, 'Please provide mobile number and password', null, 400).send(res);
  }
  
  const user = await authService.loginCustomer(mobileNumber, password);
  return new ApiResponse(true, 'Login successful', user).send(res);
});

// @desc    Admin Google Login
// @route   POST /api/auth/admin/google
const adminGoogleAuth = catchAsync(async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    return new ApiResponse(false, 'Please provide Google idToken', null, 400).send(res);
  }
  const user = await authService.adminGoogleAuth(idToken);
  return new ApiResponse(true, 'Admin login successful', user).send(res);
});

// @desc    Admin Dev Login Bypass
// @route   POST /api/v1/auth/admin/dev-login
const devAdminLogin = catchAsync(async (req, res) => {
  const jwt = require('jsonwebtoken');
  const User = require('../models/User');
  
  let adminUser = await User.findOne({ email: 'admin@saravanavel-crackers.com' });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'Super Administrator',
      email: 'admin@saravanavel-crackers.com',
      password: 'hashed_password', // Mock since it's dev bypass
      role: 'super-admin'
    });
  }
  
  const token = jwt.sign({ id: adminUser._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
  
  const userObj = { ...adminUser._doc, token };
  delete userObj.password;
  
  return new ApiResponse(true, 'Admin Dev login successful', userObj).send(res);
});

// @desc    Get all customers
// @route   GET /api/v1/auth/customers
const getCustomers = catchAsync(async (req, res) => {
  const User = require('../models/User');
  const Order = require('../models/Order');
  
  const customers = await User.find({ role: 'customer' }).select('-password').lean();
  
  // Also calculate total spent and orders count for each customer
  const enrichedCustomers = await Promise.all(customers.map(async (customer) => {
    const orders = await Order.find({ user: customer._id, isPaid: true });
    const ordersCount = orders.length;
    const spent = orders.reduce((sum, order) => sum + order.totalPrice, 0);
    return {
      id: customer._id.toString(),
      name: customer.name,
      email: customer.email || 'N/A',
      phone: customer.mobileNumber ? '+91 ' + customer.mobileNumber : 'N/A',
      ordersCount,
      spent,
      status: 'Active'
    };
  }));

  return new ApiResponse(true, 'Customers fetched', enrichedCustomers).send(res);
});

// @desc    Update customer profile
// @route   PUT /api/v1/auth/customer/update
const updateCustomerProfile = catchAsync(async (req, res) => {
  const User = require('../models/User');
  const user = await User.findById(req.user._id);
  if (!user) {
    return new ApiResponse(false, 'User not found', null, 404).send(res);
  }

  user.name = req.body.name || user.name;
  user.mobileNumber = req.body.mobileNumber || user.mobileNumber;
  user.address = req.body.address || user.address;
  user.district = req.body.district || user.district;
  user.state = req.body.state || user.state;
  user.pincode = req.body.pincode || user.pincode;

  await user.save();

  const userObj = { ...user._doc };
  delete userObj.password;
  
  return new ApiResponse(true, 'Profile updated successfully', userObj).send(res);
});

module.exports = { registerCustomer, loginCustomer, adminGoogleAuth, devAdminLogin, getUserProfile, getCustomers, updateCustomerProfile };
