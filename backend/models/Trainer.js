const mongoose = require('mongoose');

const trainerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  portfolio: [{ type: String }], // URLs to images/videos
  bio: { type: String },
  specialties: [{ type: String }],
  experience: { type: Number }, // years
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  pricePerSession: { type: Number, required: true },
  certificates: [{ type: String }], // e.g., ['Certified Personal Trainer', 'Nutrition Specialist']
  profilePicture: { type: String }, // URL to profile picture
  availability: [{
    date: { type: String }, // YYYY-MM-DD
    slots: [{ type: String }], // HH:mm
  }],
  availabilityTemplate: [{ type: String }], // Default recurring daily slots for future dates
  mapLocation: {
    address: { type: String },
    city: { type: String },
    country: { type: String },
    lat: { type: Number },
    lng: { type: Number },
    placeId: { type: String }
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Trainer', trainerSchema);
