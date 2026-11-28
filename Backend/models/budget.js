const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  category: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60,
  },
  amountPaise: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Budget must be a positive whole number of paise',
    },
  },
  month: {
    type: Number,
    required: true,
    min: 1,
    max: 12,
    validate: Number.isInteger,
  },
  year: {
    type: Number,
    required: true,
    min: 2000,
    max: 9999,
    validate: Number.isInteger,
  },
}, { timestamps: true });

budgetSchema.index({ user: 1, category: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.models.Budget || mongoose.model('Budget', budgetSchema);
