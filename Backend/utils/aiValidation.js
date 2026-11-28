const { z } = require('zod');

const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  chatId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
}).strict();

const chatIdParamSchema = z.object({
  chatId: z.string().regex(/^[a-f0-9]{24}$/i),
}).strict();

module.exports = { chatIdParamSchema, chatRequestSchema };
