const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'saravanavel-crackers',
  });
}

class AuthService {
  async registerCustomer(userData) {
    const { name, mobileNumber, password, state, district, address, pincode } = userData;

    // Check if user exists
    const existingUser = await User.findOne({ mobileNumber });
    if (existingUser) {
      throw new Error('Mobile number is already registered.');
    }

    const fallbackEmail = `${mobileNumber.replace(/\\D/g, '')}@customer.local`;

    const user = await User.create({
      name,
      mobileNumber,
      email: fallbackEmail,
      password, // Password hashing is handled by pre-save middleware in User model
      state,
      district,
      address,
      pincode,
      provider: 'local',
      role: 'customer'
    });

    try {
      const Notification = require('../models/Notification');
      const { getIO } = require('../utils/socket');
      
      const newNotif = await Notification.create({
        type: 'NEW_USER_REGISTERED',
        title: 'New User Registered',
        message: `${name} (${mobileNumber}) just registered.`
      });
      
      const io = getIO();
      if (io) {
        io.emit('notification', {
          type: 'NEW_USER_REGISTERED',
          name,
          mobileNumber,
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

    return {
      _id: user._id,
      name: user.name,
      mobileNumber: user.mobileNumber,
      state: user.state,
      role: user.role,
      token: generateToken(user._id, user.role)
    };
  }

  async loginCustomer(mobileNumber, password) {
    const user = await User.findOne({ mobileNumber });
    if (!user) {
      throw new Error('Invalid mobile number or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new Error('Invalid mobile number or password.');
    }

    return {
      _id: user._id,
      name: user.name,
      mobileNumber: user.mobileNumber,
      state: user.state,
      role: user.role,
      token: generateToken(user._id, user.role)
    };
  }

  async adminGoogleAuth(idToken) {
    const allowedEmail = process.env.SUPER_ADMIN_EMAIL || 'crackerssaravanavel@gmail.com';

    let payload;
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      payload = decodedToken;
    } catch (e) {
      throw new Error('Invalid Google Token');
    }

    const { email, name, picture } = payload;
    
    if (email.toLowerCase() !== allowedEmail.toLowerCase()) {
      throw new Error('Access Denied. Unauthorized Google account.');
    }

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      user = await User.create({
        name: name || 'Super Admin',
        email: email.toLowerCase(),
        avatar: picture,
        provider: 'google',
        role: 'superadmin'
      });
    } else {
      user.avatar = picture;
      user.provider = 'google';
      user.role = 'superadmin';
      await user.save();
    }

    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      token: generateToken(user._id, user.role)
    };
  }
}

module.exports = new AuthService();
