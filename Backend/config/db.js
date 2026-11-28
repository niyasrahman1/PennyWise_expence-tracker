const mongoose = require('mongoose');

async function connectDB(uri) {
  await mongoose.connect(uri);
  console.info('MongoDB connected');
}

module.exports = connectDB;