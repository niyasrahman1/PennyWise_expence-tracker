const Transaction = require('../models/transaction');
const { AppError } = require('../utils/AppError');
const { parseBillText } = require('../utils/billParser');

async function scanBillAndSave(req, res) {
  const { text, date } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    throw new AppError(400, 'Could not read text from the bill image. Please try a clearer photo.');
  }

  const parsed = parseBillText(text);
  if (!parsed) {
    throw new AppError(400, 'Could not detect an amount on this bill. Please try a clearer photo or add manually.');
  }

  const transaction = await Transaction.create({
    user: req.user.id,
    type: 'expense',
    category: parsed.category,
    amountPaise: parsed.amountPaise,
    note: parsed.note,
    date: date ? new Date(date) : new Date(),
  });

  res.status(201).json({
    transaction,
    parsed,
  });
}

module.exports = { scanBillAndSave };
