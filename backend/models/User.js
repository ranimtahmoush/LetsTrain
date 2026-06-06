const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['client', 'trainer', 'admin'], required: true },
  isAdmin: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: false },
  emailVerificationToken: { type: String, default: null },
  emailVerificationExpires: { type: Date, default: null },
  resetPasswordToken: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
  profilePicture: { type: String, default: '' },
  location: { type: String }, // City in Lebanon
  phone: { type: String },
  instagram: { type: String }, // Instagram handle
  tiktok: { type: String }, // TikTok handle
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
