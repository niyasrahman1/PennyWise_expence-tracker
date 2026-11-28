const Transaction = require('../models/transaction');
const { AppError } = require('../utils/AppError');
const categories = require('../utils/categories');

async function listTransactions(req, res) {
  const filter = { user: req.user._id };
  const { from, to, category, type, page, limit } = req.query;

  if (type && !['income', 'expense'].includes(type)) {
    throw new AppError(400, 'Transaction type must be income or expense');
  }
  if (type) filter.type = type;
  if (category) filter.category = String(category).trim();
  if (from || to) {
    const dateFilter = {};
    if (from) {
      dateFilter.$gte = new Date(from);
      if (Number.isNaN(dateFilter.$gte.getTime())) {
        throw new AppError(400, 'The from date is invalid');
      }
    }
    if (to) {
      dateFilter.$lte = new Date(to);
      if (Number.isNaN(dateFilter.$lte.getTime())) {
        throw new AppError(400, 'The to date is invalid');
      }
    }
    filter.date = dateFilter;
  }

  let parsedPage;
  let parsedLimit;
  if (page !== undefined || limit !== undefined) {
    parsedPage = Number(page || 1);
    parsedLimit = Number(limit || 50);
    if (!Number.isInteger(parsedPage) || parsedPage < 1
      || !Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      throw new AppError(400, 'Page must be positive and limit must be between 1 and 100');
    }
  }

  let query = Transaction.find(filter).sort({ date: -1 });
  if (parsedPage !== undefined) {
    query = query.skip((parsedPage - 1) * parsedLimit).limit(parsedLimit);
  }

  const transactions = await query;
  res.json({ transactions });
}

async function createTransaction(req, res) {
  const details = {
    user: req.user._id,
    type: req.body.type,
    category: req.body.category,
    amountPaise: req.body.amountPaise,
    note: req.body.note,
  };
  if (req.body.date) details.date = req.body.date;
  const transaction = await Transaction.create(details);
  res.status(201).json({ transaction });
}

async function updateTransaction(req, res) {
  const filter = { _id: req.params.id, user: req.user._id };
  const currentTransaction = await Transaction.findOne(filter);
  if (!currentTransaction) throw new AppError(404, 'Transaction not found');
  const nextType = req.body.type || currentTransaction.type;
  const nextCategory = req.body.category || currentTransaction.category;
  if (!categories[nextType].includes(nextCategory)) {
    throw new AppError(400, `Choose a valid ${nextType} category`);
  }

  const transaction = await Transaction.findOneAndUpdate(
    filter,
    req.body,
    { new: true, runValidators: true },
  );
  if (!transaction) throw new AppError(404, 'Transaction not found');
  res.json({ transaction });
}

async function deleteTransaction(req, res) {
  const transaction = await Transaction.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!transaction) throw new AppError(404, 'Transaction not found');
  res.status(204).end();
}

module.exports = {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
};
