const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  displayName: { type: String },
  photoURL: { type: String },
  provider: { 
    type: String,
    enum: ['google', 'facebook', 'twitter', 'password', 'github']
  },
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date, default: Date.now },
}, { timestamps: true });

UserSchema.index({ firebaseUid: 1 });
UserSchema.index({ email: 1 });

module.exports = mongoose.model('User', UserSchema);