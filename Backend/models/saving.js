const mongoose = require('mongoose');

const savingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  amountPaise: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isSafeInteger,
      message: 'Amount must be a positive whole number of paise',
    },
  },
  category: {
    type: String,
    trim: true,
    maxlength: 60,
    default: 'General',
  },
  note: {
    type: String,
    trim: true,
    maxlength: 240,
    default: '',
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
}, { timestamps: true });

savingSchema.index({ user: 1, date: -1 });

module.exports = mongoose.models.Saving || mongoose.model('Saving', savingSchema);
