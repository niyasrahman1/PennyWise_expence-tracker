const { z } = require('zod');
const categories = require('./categories');

const createTransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  category: z.string().trim().min(1).max(60),
  amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  note: z.string().trim().max(240).optional().default(''),
  date: z.coerce.date().optional(),
}).superRefine((transaction, context) => {
  if (!categories[transaction.type].includes(transaction.category)) {
    context.addIssue({
      code: 'custom',
      path: ['category'],
      message: `Choose a valid ${transaction.type} category`,
    });
  }
});

const updateTransactionSchema = z.object({
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().trim().refine(
    (category) => [...categories.expense, ...categories.income].includes(category),
    'Choose a valid category',
  ).optional(),
  amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
  note: z.string().trim().max(240).optional(),
  date: z.coerce.date().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update',
});

module.exports = { createTransactionSchema, updateTransactionSchema };
