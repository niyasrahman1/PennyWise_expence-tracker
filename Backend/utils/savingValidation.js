const { z } = require('zod');

const createSavingSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title for this saving').max(100),
  amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  category: z.string().trim().min(1).max(60).optional().default('General'),
  note: z.string().trim().max(240).optional().default(''),
  date: z.coerce.date().optional(),
});

const updateSavingSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  note: z.string().trim().max(240).optional(),
  date: z.coerce.date().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update',
});

module.exports = { createSavingSchema, updateSavingSchema };
