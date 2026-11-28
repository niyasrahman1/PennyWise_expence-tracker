const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  refreshTokenHash: {
    type: String,
    select: false,
  },
}, { timestamps: true });

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};
userSchema.methods.setPassword = async function setPassword(password) {
  this.password = await bcrypt.hash(password, 12);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);