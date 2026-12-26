const mongoose = require('mongoose');
const Saving = require('../models/saving');
const { AppError } = require('../utils/AppError');

async function listSavings(req, res) {
  const savings = await Saving.find({ user: req.user.id }).sort({ date: -1, createdAt: -1 });
  const totalSavedPaise = savings.reduce((sum, item) => sum + item.amountPaise, 0);
  res.json({ savings, totalSavedPaise });
}

async function createSaving(req, res) {
  const saving = await Saving.create({
    user: req.user.id,
    title: req.body.title,
    amountPaise: req.body.amountPaise,
    category: req.body.category || 'General',
    note: req.body.note || '',
    date: req.body.date || new Date(),
  });
  res.status(201).json({ saving });
}

async function updateSaving(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError(400, 'Invalid saving ID');
  }
  const saving = await Saving.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: req.body },
    { new: true, runValidators: true },
  );
  if (!saving) {
    throw new AppError(404, 'Saving not found');
  }
  res.json({ saving });
}

async function deleteSaving(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError(400, 'Invalid saving ID');
  }
  const saving = await Saving.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!saving) {
    throw new AppError(404, 'Saving not found');
  }
  res.json({ deletedId: saving._id });
}

module.exports = {
  listSavings,
  createSaving,
  updateSaving,
  deleteSaving,
};
