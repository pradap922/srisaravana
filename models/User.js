const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, sparse: true },
  password: { type: String },
  role: { type: String, enum: ['customer', 'admin', 'super-admin', 'staff-admin', 'superadmin'], default: 'customer' },
  mobileNumber: { type: String, unique: true, sparse: true },
  avatar: { type: String },
  provider: { type: String, default: 'local' },
  state: { type: String },
  district: { type: String },
  address: { type: String },
  pincode: { type: String },
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }]
}, {
  timestamps: true
});

// Hash password before saving if modified
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

UserSchema.index({ role: 1 });

module.exports = mongoose.model('User', UserSchema);
