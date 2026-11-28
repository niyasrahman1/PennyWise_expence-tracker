const Transaction = require('../models/transaction');
const financialDataService = require('../services/financialDataService');
const { executeFinancialTool } = require('../services/financialTools');

const userId = '507f1f77bcf86cd799439011';

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('category breakdown uses the authenticated owner and inclusive date range', async () => {
  const aggregate = jest.spyOn(Transaction, 'aggregate').mockResolvedValue([
    { _id: 'Food', amountPaise: 125000, transactionCount: 3 },
    { _id: 'Rent', amountPaise: 1000000, transactionCount: 1 },
  ]);

  const result = await financialDataService.getExpensesByCategory(userId, {
    startDate: '2026-03-01',
    endDate: '2026-03-31',
    category: 'food',
  });

  expect(result.categories).toEqual([{
    category: 'Food',
    amount: '₹1,250.00',
    transactionCount: 3,
  }]);
  expect(aggregate.mock.calls[0][0][0].$match).toEqual({
    user: expect.objectContaining({ _id: expect.anything() }),
    type: 'expense',
    date: {
      $gte: new Date('2026-03-01T00:00:00.000Z'),
      $lt: new Date('2026-04-01T00:00:00.000Z'),
    },
  });
  expect(aggregate.mock.calls[0][0][0].$match.user.toString()).toBe(userId);
});

test('top expenses are limited, owner-scoped, and exclude transaction notes', async () => {
  const records = [{
    category: 'Travel',
    amountPaise: 450000,
    date: new Date('2026-03-10T00:00:00.000Z'),
    note: 'private detail',
  }];
  const query = {
    select: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(records),
  };
  const find = jest.spyOn(Transaction, 'find').mockReturnValue(query);

  const result = await financialDataService.getTopExpenses(userId, {
    startDate: '2026-03-01',
    endDate: '2026-03-31',
  });

  expect(find.mock.calls[0][0].user.toString()).toBe(userId);
  expect(find.mock.calls[0][0].type).toBe('expense');
  expect(query.select).toHaveBeenCalledWith('category amountPaise date -_id');
  expect(query.limit).toHaveBeenCalledWith(5);
  expect(result.expenses).toEqual([{
    category: 'Travel',
    amount: '₹4,500.00',
    date: '2026-03-10',
  }]);
  expect(JSON.stringify(result)).not.toContain('private detail');
});

test('savings are calculated from backend totals for the requested period', async () => {
  jest.spyOn(Transaction, 'aggregate').mockResolvedValue([
    { _id: { type: 'income', category: 'Salary' }, amountPaise: 5000000, transactionCount: 1 },
    { _id: { type: 'expense', category: 'Food' }, amountPaise: 1250000, transactionCount: 2 },
  ]);

  const result = await financialDataService.getSavingsSummary(userId, {
    startDate: '2026-03-01',
    endDate: '2026-03-31',
  });

  expect(result).toEqual({
    startDate: '2026-03-01',
    endDate: '2026-03-31',
    income: '₹50,000.00',
    expenses: '₹12,500.00',
    savings: '₹37,500.00',
    savingsRate: '75.0%',
    transactionCount: 3,
  });
});

test('omitted range dates resolve to the current UTC month', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2026-03-15T12:00:00.000Z'));
  const aggregate = jest.spyOn(Transaction, 'aggregate').mockResolvedValue([]);

  const result = await financialDataService.getSavingsSummary(userId, {});

  expect(result.startDate).toBe('2026-03-01');
  expect(result.endDate).toBe('2026-03-31');
  expect(aggregate.mock.calls[0][0][0].$match.date).toEqual({
    $gte: new Date('2026-03-01T00:00:00.000Z'),
    $lt: new Date('2026-04-01T00:00:00.000Z'),
  });
});

test('monthly comparison includes the previous month and a calculated change', async () => {
  jest.spyOn(Transaction, 'aggregate')
    .mockResolvedValueOnce([
      { _id: { type: 'expense', category: 'Food' }, amountPaise: 125000, transactionCount: 1 },
    ])
    .mockResolvedValueOnce([
      { _id: { type: 'expense', category: 'Food' }, amountPaise: 100000, transactionCount: 1 },
    ]);

  const result = await financialDataService.compareMonthlyExpenses(userId, { month: 3, year: 2026 });

  expect(result.currentMonth.month).toBe('March 2026');
  expect(result.previousMonth.month).toBe('February 2026');
  expect(result.expenseChange).toEqual({
    amount: '₹250.00',
    direction: 'increase',
    percentage: '25.0%',
  });
});

test('financial tools reject unknown functions and invalid calendar dates without querying data', async () => {
  const aggregate = jest.spyOn(Transaction, 'aggregate');
  const find = jest.spyOn(Transaction, 'find');

  await expect(executeFinancialTool(userId, 'run_database_query', {}))
    .resolves.toEqual({ error: 'This financial function is not available.' });
  await expect(executeFinancialTool(userId, 'get_top_expenses', {
    startDate: '2026-02-31',
    endDate: '2026-03-01',
  })).resolves.toEqual(expect.objectContaining({ error: expect.stringMatching(/calendar date/i) }));
  await expect(executeFinancialTool(userId, 'get_monthly_summary', {
    month: 3,
  })).resolves.toEqual(expect.objectContaining({ error: expect.stringMatching(/both month and year/i) }));

  expect(aggregate).not.toHaveBeenCalled();
  expect(find).not.toHaveBeenCalled();
});
