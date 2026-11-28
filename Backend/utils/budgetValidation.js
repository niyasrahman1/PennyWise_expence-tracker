const { z } = require('zod');
const categories = require('./categories');

const createBudgetSchema = z.object({
  category: z.string().trim().refine(
    (category) => categories.expense.includes(category),
    'Choose a valid expense category',
  ),
  amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(9999),
});

module.exports = { createBudgetSchema };