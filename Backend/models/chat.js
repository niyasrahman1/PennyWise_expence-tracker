const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 4000,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const modelUsageSchema = new mongoose.Schema({
  requests: { type: Number, min: 0, default: 0 },
  promptTokens: { type: Number, min: 0, default: 0 },
  completionTokens: { type: Number, min: 0, default: 0 },
  durationMs: { type: Number, min: 0, default: 0 },
}, { _id: false });

const chatSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    trim: true,
    maxlength: 80,
    default: 'New conversation',
  },
  messages: {
    type: [messageSchema],
    default: [],
  },
  modelUsage: {
    type: modelUsageSchema,
    default: () => ({}),
  },
}, { timestamps: true, optimisticConcurrency: true });

chatSchema.index({ user: 1, updatedAt: -1 });

module.exports = mongoose.models.Chat || mongoose.model('Chat', chatSchema);
