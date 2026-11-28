const mongoose = require('mongoose');
const Budget = require('../models/budget');
const Transaction = require('../models/transaction');
const { AppError } = require('../utils/AppError');

function getPeriod(monthValue, yearValue) {
  const now = new Date();
  const month = monthValue === undefined ? now.getMonth() + 1 : Number(monthValue);
  const year = yearValue === undefined ? now.getFullYear() : Number(yearValue);
  if (!Number.isInteger(month) || month < 1 || month > 12
    || !Number.isInteger(year) || year < 2000 || year > 9999) {
    throw new AppError(400, 'Choose a valid month and year');
  }
  return { month, year };
}

async function listBudgets(req, res) {
  const { month, year } = getPeriod(req.query.month, req.query.year);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  const [budgets, spending] = await Promise.all([
    Budget.find({ user: req.user._id, month, year }).sort({ category: 1 }),
    Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(req.user._id),
          type: 'expense',
          date: { $gte: start, $lt: end },
        },
      },
      { $group: { _id: '$category', spentPaise: { $sum: '$amountPaise' } } },
    ]),
  ]);
  const spentByCategory = new Map(spending.map((item) => [item._id, item.spentPaise]));
  res.json({
    budgets: budgets.map((budget) => ({
      ...budget.toObject(),
      spentPaise: spentByCategory.get(budget.category) || 0,
    })),
  });
}

async function saveBudget(req, res) {
  const { category, amountPaise, month, year } = req.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, category, month, year },
    { $set: { amountPaise } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  res.status(200).json({ budget });
}

async function deleteBudget(req, res) {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!budget) throw new AppError(404, 'Budget not found');
  res.status(204).end();
}

module.exports = { deleteBudget, listBudgets, saveBudget };