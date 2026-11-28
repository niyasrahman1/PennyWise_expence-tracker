const mongoose = require('mongoose');
const Budget = require('../models/budget');
const Transaction = require('../models/transaction');
const { AppError } = require('../utils/AppError');

function formatCurrency(amountPaise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountPaise / 100);
}

function periodLabel(start) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(start);
}

async function getPeriodTotals(userId, start, end) {
  const records = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: { type: '$type', category: '$category' },
        amountPaise: { $sum: '$amountPaise' },
        transactionCount: { $sum: 1 },
      },
    },
    { $sort: { '_id.type': 1, '_id.category': 1 } },
  ]);

  let incomePaise = 0;
  let expensePaise = 0;
  let transactionCount = 0;
  const expensesByCategory = [];

  records.forEach((record) => {
    const amountPaise = Number(record.amountPaise || 0);
    const count = Number(record.transactionCount || 0);
    transactionCount += count;
    if (record._id.type === 'income') {
      incomePaise += amountPaise;
    } else if (record._id.type === 'expense') {
      expensePaise += amountPaise;
      expensesByCategory.push({
        category: record._id.category,
        amountPaise,
        transactionCount: count,
      });
    }
  });

  expensesByCategory.sort((a, b) => b.amountPaise - a.amountPaise);
  return {
    incomePaise,
    expensePaise,
    netPaise: incomePaise - expensePaise,
    transactionCount,
    expensesByCategory,
  };
}

function presentPeriod(start, totals) {
  return {
    month: periodLabel(start),
    income: formatCurrency(totals.incomePaise),
    expenses: formatCurrency(totals.expensePaise),
    net: formatCurrency(totals.netPaise),
    transactionCount: totals.transactionCount,
    expensesByCategory: totals.expensesByCategory.map((item) => ({
      category: item.category,
      amount: formatCurrency(item.amountPaise),
      transactionCount: item.transactionCount,
    })),
  };
}

async function getFinancialSummary(userId, now = new Date()) {
  const scopedUserId = new mongoose.Types.ObjectId(userId);
  const currentStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const previousStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const currentMonthNumber = currentStart.getUTCMonth() + 1;
  const currentYear = currentStart.getUTCFullYear();

  const [currentTotals, previousTotals, budgets] = await Promise.all([
    getPeriodTotals(scopedUserId, currentStart, nextStart),
    getPeriodTotals(scopedUserId, previousStart, currentStart),
    Budget.find({ user: scopedUserId, month: currentMonthNumber, year: currentYear })
      .select('category amountPaise -_id')
      .lean(),
  ]);

  const expensesByCategory = new Map(
    currentTotals.expensesByCategory.map((item) => [item.category, item.amountPaise]),
  );
  const expenseChangePaise = currentTotals.expensePaise - previousTotals.expensePaise;
  const expenseChangePercent = previousTotals.expensePaise === 0
    ? null
    : Number(((expenseChangePaise / previousTotals.expensePaise) * 100).toFixed(1));

  return {
    currency: 'INR',
    currentMonth: presentPeriod(currentStart, currentTotals),
    previousMonth: presentPeriod(previousStart, previousTotals),
    expenseChangeFromPreviousMonth: {
      amount: formatCurrency(expenseChangePaise),
      direction: expenseChangePaise > 0 ? 'increase' : expenseChangePaise < 0 ? 'decrease' : 'no change',
      percentage: expenseChangePercent === null ? null : `${Math.abs(expenseChangePercent).toFixed(1)}%`,
    },
    currentMonthBudgets: budgets.map((budget) => {
      const spentPaise = expensesByCategory.get(budget.category) || 0;
      const remainingPaise = budget.amountPaise - spentPaise;
      return {
        category: budget.category,
        limit: formatCurrency(budget.amountPaise),
        spent: formatCurrency(spentPaise),
        remaining: formatCurrency(remainingPaise),
        percentUsed: Math.round((spentPaise / budget.amountPaise) * 100),
      };
    }),
  };
}

function monthBounds(month, year) {
  const now = new Date();
  const selectedMonth = month === undefined ? now.getUTCMonth() + 1 : month;
  const selectedYear = year === undefined ? now.getUTCFullYear() : year;
  if (!Number.isInteger(selectedMonth) || selectedMonth < 1 || selectedMonth > 12
    || !Number.isInteger(selectedYear) || selectedYear < 2000 || selectedYear > 9999) {
    throw new AppError(400, 'A valid month and year are required.');
  }

  return {
    month: selectedMonth,
    year: selectedYear,
    start: new Date(Date.UTC(selectedYear, selectedMonth - 1, 1)),
    end: new Date(Date.UTC(selectedYear, selectedMonth, 1)),
  };
}

function dateRangeBounds({ startDate, endDate }) {
  if (startDate === undefined && endDate === undefined) {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return {
      start,
      end,
      startDate: start.toISOString().slice(0, 10),
      endDate: new Date(end.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    };
  }
  if (!startDate || !endDate) {
    throw new AppError(400, 'Provide both start and end dates.');
  }

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const lastDay = new Date(`${endDate}T00:00:00.000Z`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(lastDay.getTime())
    || start.toISOString().slice(0, 10) !== startDate
    || lastDay.toISOString().slice(0, 10) !== endDate
    || start > lastDay) {
    throw new AppError(400, 'Enter a valid date range.');
  }

  return {
    start,
    end: new Date(lastDay.getTime() + 24 * 60 * 60 * 1000),
    startDate,
    endDate,
  };
}

function presentTotals(start, totals) {
  return {
    month: periodLabel(start),
    income: formatCurrency(totals.incomePaise),
    expenses: formatCurrency(totals.expensePaise),
    net: formatCurrency(totals.netPaise),
    transactionCount: totals.transactionCount,
    expensesByCategory: totals.expensesByCategory.map((item) => ({
      category: item.category,
      amount: formatCurrency(item.amountPaise),
      transactionCount: item.transactionCount,
    })),
  };
}

async function getMonthlySummary(userId, options = {}) {
  const { month, year, start, end } = monthBounds(options.month, options.year);
  const scopedUserId = new mongoose.Types.ObjectId(userId);
  const [totals, budgets] = await Promise.all([
    getPeriodTotals(scopedUserId, start, end),
    Budget.find({ user: scopedUserId, month, year })
      .select('category amountPaise -_id')
      .lean(),
  ]);
  const expensesByCategory = new Map(
    totals.expensesByCategory.map((item) => [item.category, item.amountPaise]),
  );

  return {
    ...presentTotals(start, totals),
    budgets: budgets.map((budget) => {
      const spentPaise = expensesByCategory.get(budget.category) || 0;
      return {
        category: budget.category,
        limit: formatCurrency(budget.amountPaise),
        spent: formatCurrency(spentPaise),
        remaining: formatCurrency(budget.amountPaise - spentPaise),
        percentUsed: Math.round((spentPaise / budget.amountPaise) * 100),
      };
    }),
  };
}

async function getExpensesByCategory(userId, options) {
  const { start, end, startDate, endDate } = dateRangeBounds(options);
  const scopedUserId = new mongoose.Types.ObjectId(userId);
  const records = await Transaction.aggregate([
    {
      $match: {
        user: scopedUserId,
        type: 'expense',
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: '$category',
        amountPaise: { $sum: '$amountPaise' },
        transactionCount: { $sum: 1 },
      },
    },
    { $sort: { amountPaise: -1, _id: 1 } },
  ]);
  const category = options.category?.trim().toLocaleLowerCase('en-IN');

  return {
    startDate,
    endDate,
    categories: records
      .filter((record) => !category || record._id.toLocaleLowerCase('en-IN') === category)
      .map((record) => ({
        category: record._id,
        amount: formatCurrency(Number(record.amountPaise || 0)),
        transactionCount: Number(record.transactionCount || 0),
      })),
  };
}

async function compareMonthlyExpenses(userId, options = {}) {
  const { month, year, start, end } = monthBounds(options.month, options.year);
  const previousStart = new Date(Date.UTC(year, month - 2, 1));
  const scopedUserId = new mongoose.Types.ObjectId(userId);
  const [currentTotals, previousTotals] = await Promise.all([
    getPeriodTotals(scopedUserId, start, end),
    getPeriodTotals(scopedUserId, previousStart, start),
  ]);
  const differencePaise = currentTotals.expensePaise - previousTotals.expensePaise;
  const percentage = previousTotals.expensePaise === 0
    ? null
    : Number(((differencePaise / previousTotals.expensePaise) * 100).toFixed(1));

  return {
    currentMonth: presentTotals(start, currentTotals),
    previousMonth: presentTotals(previousStart, previousTotals),
    expenseChange: {
      amount: formatCurrency(differencePaise),
      direction: differencePaise > 0 ? 'increase' : differencePaise < 0 ? 'decrease' : 'no change',
      percentage: percentage === null ? null : `${Math.abs(percentage).toFixed(1)}%`,
    },
  };
}

async function getTopExpenses(userId, options) {
  const { start, end, startDate, endDate } = dateRangeBounds(options);
  const scopedUserId = new mongoose.Types.ObjectId(userId);
  const transactions = await Transaction.find({
    user: scopedUserId,
    type: 'expense',
    date: { $gte: start, $lt: end },
  })
    .select('category amountPaise date -_id')
    .sort({ amountPaise: -1, date: -1 })
    .limit(options.limit || 5)
    .lean();

  return {
    startDate,
    endDate,
    expenses: transactions.map((transaction) => ({
      category: transaction.category,
      amount: formatCurrency(transaction.amountPaise),
      date: transaction.date.toISOString().slice(0, 10),
    })),
  };
}

async function getSavingsSummary(userId, options) {
  const { start, end, startDate, endDate } = dateRangeBounds(options);
  const totals = await getPeriodTotals(new mongoose.Types.ObjectId(userId), start, end);

  return {
    startDate,
    endDate,
    income: formatCurrency(totals.incomePaise),
    expenses: formatCurrency(totals.expensePaise),
    savings: formatCurrency(totals.netPaise),
    savingsRate: totals.incomePaise === 0
      ? null
      : `${((totals.netPaise / totals.incomePaise) * 100).toFixed(1)}%`,
    transactionCount: totals.transactionCount,
  };
}

module.exports = {
  compareMonthlyExpenses,
  dateRangeBounds,
  formatCurrency,
  getExpensesByCategory,
  getFinancialSummary,
  getMonthlySummary,
  getPeriodTotals,
  getSavingsSummary,
  getTopExpenses,
  monthBounds,
};
