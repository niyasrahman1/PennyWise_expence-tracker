const { z } = require('zod');
const financialDataService = require('./financialDataService');

const monthYearSchema = z.object({
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).max(9999).optional(),
}).strict().superRefine((value, context) => {
  if ((value.month === undefined) !== (value.year === undefined)) {
    context.addIssue({
      code: 'custom',
      message: 'Provide both month and year, or omit both to use the current month.',
    });
  }
});

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Enter a real calendar date.');
function validateDateRange(value, context) {
  if ((value.startDate === undefined) !== (value.endDate === undefined)) {
    context.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'Provide both dates, or omit both to use the current month.',
    });
    return;
  }
  if (value.startDate === undefined) return;
  if (value.startDate > value.endDate) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be on or after start date.' });
  }
}

const dateRangeSchema = z.object({
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
}).strict().superRefine(validateDateRange);

const categorySchema = z.object({
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
  category: z.string().trim().min(1).max(60).optional(),
}).strict().superRefine(validateDateRange);

const topExpensesSchema = z.object({
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
  limit: z.number().int().min(1).max(10).optional(),
}).strict().superRefine(validateDateRange);

const tools = {
  get_monthly_summary: {
    schema: monthYearSchema,
    handler: financialDataService.getMonthlySummary,
    definition: {
      type: 'function',
      function: {
        name: 'get_monthly_summary',
        description: 'Get income, expenses, net savings, category totals, and budget progress for a month. Omit month and year for the current month.',
        parameters: {
          type: 'object',
          properties: {
            month: { type: 'integer', minimum: 1, maximum: 12 },
            year: { type: 'integer', minimum: 2000, maximum: 9999 },
          },
          additionalProperties: false,
        },
      },
    },
  },
  get_expenses_by_category: {
    schema: categorySchema,
    handler: financialDataService.getExpensesByCategory,
    definition: {
      type: 'function',
      function: {
        name: 'get_expenses_by_category',
        description: 'Get expense totals grouped by category for an inclusive date range, optionally matching one category. Omit dates to use the current month.',
        parameters: {
          type: 'object',
          properties: {
            startDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            endDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            category: { type: 'string', minLength: 1, maxLength: 60 },
          },
          additionalProperties: false,
        },
      },
    },
  },
  compare_monthly_expenses: {
    schema: monthYearSchema,
    handler: financialDataService.compareMonthlyExpenses,
    definition: {
      type: 'function',
      function: {
        name: 'compare_monthly_expenses',
        description: 'Compare expense totals for a selected month and its previous month. Omit month and year for the current month.',
        parameters: {
          type: 'object',
          properties: {
            month: { type: 'integer', minimum: 1, maximum: 12 },
            year: { type: 'integer', minimum: 2000, maximum: 9999 },
          },
          additionalProperties: false,
        },
      },
    },
  },
  get_top_expenses: {
    schema: topExpensesSchema,
    handler: financialDataService.getTopExpenses,
    definition: {
      type: 'function',
      function: {
        name: 'get_top_expenses',
        description: 'Get the largest individual expenses in an inclusive date range, defaulting to the current month. Does not return notes or other private transaction details.',
        parameters: {
          type: 'object',
          properties: {
            startDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            endDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            limit: { type: 'integer', minimum: 1, maximum: 10 },
          },
          additionalProperties: false,
        },
      },
    },
  },
  get_savings_summary: {
    schema: dateRangeSchema,
    handler: financialDataService.getSavingsSummary,
    definition: {
      type: 'function',
      function: {
        name: 'get_savings_summary',
        description: 'Calculate income minus expenses and savings rate for an inclusive date range. Omit dates to use the current month.',
        parameters: {
          type: 'object',
          properties: {
            startDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            endDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
          },
          additionalProperties: false,
        },
      },
    },
  },
};

function getToolDefinitions() {
  return Object.values(tools).map((tool) => tool.definition);
}

function decodeArguments(value) {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

async function executeFinancialTool(userId, name, rawArguments) {
  const tool = tools[name];
  if (!tool) return { error: 'This financial function is not available.' };

  const argumentsValue = decodeArguments(rawArguments);
  if (!argumentsValue || typeof argumentsValue !== 'object' || Array.isArray(argumentsValue)) {
    return { error: 'Function arguments must be a JSON object.' };
  }

  const parsed = tool.schema.safeParse(argumentsValue);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join('.') || 'arguments'}: ${issue.message}`);
    return { error: `Invalid function arguments: ${issues.join('; ')}` };
  }

  return tool.handler(userId, parsed.data);
}

module.exports = { executeFinancialTool, getToolDefinitions };
