process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-at-least-32-characters';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-that-is-at-least-32-characters';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const Budget = require('../models/budget');
const Chat = require('../models/chat');
const Transaction = require('../models/transaction');
const User = require('../models/user');
const financialDataService = require('../services/financialDataService');
const ollamaService = require('../services/ollamaService');
const { AppError } = require('../utils/AppError');

const testUserId = '507f1f77bcf86cd799439011';
const testSummary = {
  currency: 'INR',
  currentMonth: {
    month: 'March 2026',
    income: '₹2,000.00',
    expenses: '₹1,250.00',
    net: '₹750.00',
    transactionCount: 3,
    expensesByCategory: [{ category: 'Food', amount: '₹250.00', transactionCount: 1 }],
  },
  previousMonth: {
    month: 'February 2026',
    income: '₹0.00',
    expenses: '₹500.00',
    net: '−₹500.00',
    transactionCount: 1,
    expensesByCategory: [{ category: 'Food', amount: '₹500.00', transactionCount: 1 }],
  },
  expenseChangeFromPreviousMonth: {
    amount: '₹750.00',
    direction: 'increase',
    percentage: '150.0%',
  },
  currentMonthBudgets: [],
};

function accessToken() {
  return jwt.sign({ sub: testUserId }, process.env.JWT_ACCESS_SECRET, {
    issuer: 'pennywise-api',
    audience: 'pennywise-client',
    expiresIn: '5m',
  });
}

function authenticateTestUser() {
  jest.spyOn(User, 'findById').mockReturnValue({
    select: jest.fn().mockResolvedValue({ _id: testUserId }),
  });
}

describe('AI assistant API', () => {
  const originalFetch = global.fetch;
  const originalOllamaBaseUrl = process.env.OLLAMA_BASE_URL;
  const originalOllamaModel = process.env.OLLAMA_MODEL;

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalOllamaBaseUrl === undefined) delete process.env.OLLAMA_BASE_URL;
    else process.env.OLLAMA_BASE_URL = originalOllamaBaseUrl;
    if (originalOllamaModel === undefined) delete process.env.OLLAMA_MODEL;
    else process.env.OLLAMA_MODEL = originalOllamaModel;
    jest.restoreAllMocks();
  });

  test('chat endpoint requires authentication', async () => {
    const response = await request(app)
      .post('/api/ai/chat')
      .send({ message: 'How much did I spend this month?' });

    expect(response.status).toBe(401);
  });

  test('chat endpoint rejects empty and extra request data', async () => {
    authenticateTestUser();
    const summary = jest.spyOn(financialDataService, 'getFinancialSummary');

    const [emptyResponse, extraDataResponse] = await Promise.all([
      request(app)
        .post('/api/ai/chat')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({ message: '  ' }),
      request(app)
        .post('/api/ai/chat')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({ message: 'How much did I spend?', financialSummary: { expenses: '₹0' } }),
    ]);

    expect(emptyResponse.status).toBe(400);
    expect(extraDataResponse.status).toBe(400);
    expect(summary).not.toHaveBeenCalled();
  });

  test('chat creates a user-scoped conversation and saves both messages', async () => {
    authenticateTestUser();
    const generateReply = jest.spyOn(ollamaService, 'generateAssistantResponse').mockResolvedValue({
      reply: 'You spent ₹1,250 this month.',
      usage: { requests: 2, promptTokens: 50, completionTokens: 20, durationMs: 1800 },
    });
    const saveChat = jest.spyOn(Chat.prototype, 'save').mockImplementation(function save() {
      this.updatedAt = new Date();
      return Promise.resolve(this);
    });

    const response = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${accessToken()}`)
      .send({ message: 'How much did I spend this month?' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(expect.objectContaining({
      chatId: expect.any(String),
      title: 'How much did I spend this month?',
      userMessage: expect.objectContaining({ role: 'user', content: 'How much did I spend this month?' }),
      assistantMessage: expect.objectContaining({ role: 'assistant', content: 'You spent ₹1,250 this month.' }),
      modelUsage: { requests: 2, promptTokens: 50, completionTokens: 20, durationMs: 1800 },
    }));
    expect(generateReply).toHaveBeenCalledWith({
      message: 'How much did I spend this month?',
      history: [],
      userId: testUserId,
    });
    expect(saveChat).toHaveBeenCalledTimes(1);
    expect(saveChat.mock.instances[0].user.toString()).toBe(testUserId);
  });

  test('chat passes recent messages as follow-up context', async () => {
    authenticateTestUser();
    const conversation = new Chat({
      user: testUserId,
      messages: [
        { role: 'user', content: 'How much did I spend this month?' },
        { role: 'assistant', content: 'You spent ₹1,250 this month.' },
      ],
    });
    jest.spyOn(Chat, 'findOne').mockResolvedValue(conversation);
    jest.spyOn(Chat.prototype, 'save').mockImplementation(function save() {
      this.updatedAt = new Date();
      return Promise.resolve(this);
    });
    const generateReply = jest.spyOn(ollamaService, 'generateAssistantResponse').mockResolvedValue({
      reply: 'Food was your top category.',
      usage: { requests: 1, promptTokens: 20, completionTokens: 8, durationMs: 500 },
    });

    const response = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${accessToken()}`)
      .send({ chatId: conversation._id.toString(), message: 'What about food?' });

    expect(response.status).toBe(200);
    expect(Chat.findOne).toHaveBeenCalledWith({
      _id: conversation._id.toString(),
      user: testUserId,
    });
    expect(generateReply).toHaveBeenCalledWith({
      message: 'What about food?',
      history: [
        { role: 'user', content: 'How much did I spend this month?' },
        { role: 'assistant', content: 'You spent ₹1,250 this month.' },
      ],
      userId: testUserId,
    });
  });

  test('chat cannot access a conversation owned by another user', async () => {
    authenticateTestUser();
    const findChat = jest.spyOn(Chat, 'findOne').mockResolvedValue(null);
    const generateReply = jest.spyOn(ollamaService, 'generateAssistantResponse');

    const response = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${accessToken()}`)
      .send({ chatId: '507f1f77bcf86cd799439012', message: 'Continue that chat' });

    expect(response.status).toBe(404);
    expect(findChat).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439012',
      user: testUserId,
    });
    expect(generateReply).not.toHaveBeenCalled();
  });

  test('conversation listing and clearing are scoped to the authenticated user', async () => {
    authenticateTestUser();
    const query = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    };
    const findChats = jest.spyOn(Chat, 'find').mockReturnValue(query);

    const listResponse = await request(app)
      .get('/api/ai/chats')
      .set('Authorization', `Bearer ${accessToken()}`);

    expect(listResponse.status).toBe(200);
    expect(findChats).toHaveBeenCalledWith({ user: testUserId });
    expect(query.select).toHaveBeenCalledWith('title createdAt updatedAt modelUsage');
    expect(query.limit).toHaveBeenCalledWith(50);

    const deleteChats = jest.spyOn(Chat, 'deleteMany').mockResolvedValue({ deletedCount: 2 });
    const clearResponse = await request(app)
      .delete('/api/ai/chats')
      .set('Authorization', `Bearer ${accessToken()}`);

    expect(clearResponse.status).toBe(200);
    expect(clearResponse.body).toEqual({ deletedCount: 2 });
    expect(deleteChats).toHaveBeenCalledWith({ user: testUserId });
  });

  test("conversation detail and deletion cannot access another user's chat", async () => {
    authenticateTestUser();
    const chatId = '507f1f77bcf86cd799439012';
    const detailQuery = { lean: jest.fn().mockResolvedValue(null) };
    const findChat = jest.spyOn(Chat, 'findOne').mockReturnValue(detailQuery);

    const detailResponse = await request(app)
      .get(`/api/ai/chats/${chatId}`)
      .set('Authorization', `Bearer ${accessToken()}`);

    expect(detailResponse.status).toBe(404);
    expect(findChat).toHaveBeenCalledWith({ _id: chatId, user: testUserId });

    const deleteChat = jest.spyOn(Chat, 'findOneAndDelete').mockResolvedValue(null);
    const deleteResponse = await request(app)
      .delete(`/api/ai/chats/${chatId}`)
      .set('Authorization', `Bearer ${accessToken()}`);

    expect(deleteResponse.status).toBe(404);
    expect(deleteChat).toHaveBeenCalledWith({ _id: chatId, user: testUserId });
  });

  test('chat reports local model availability errors without hiding setup guidance', async () => {
    authenticateTestUser();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(ollamaService, 'generateAssistantResponse').mockRejectedValue(new AppError(
      503,
      'The local AI service is unavailable. Start Ollama and confirm the configured model is installed.',
      undefined,
      { expose: true },
    ));

    const response = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${accessToken()}`)
      .send({ message: 'How much did I spend this month?' });

    expect(response.status).toBe(503);
    expect(response.body.message).toMatch(/start ollama/i);
  });

  test('financial summary aggregates only the authenticated user and formats monthly totals', async () => {
    const currentPeriodRows = [
      { _id: { type: 'expense', category: 'Food' }, amountPaise: 25000, transactionCount: 1 },
      { _id: { type: 'expense', category: 'Rent' }, amountPaise: 100000, transactionCount: 1 },
      { _id: { type: 'income', category: 'Salary' }, amountPaise: 200000, transactionCount: 1 },
    ];
    const previousPeriodRows = [
      { _id: { type: 'expense', category: 'Food' }, amountPaise: 50000, transactionCount: 1 },
    ];
    const aggregate = jest.spyOn(Transaction, 'aggregate')
      .mockResolvedValueOnce(currentPeriodRows)
      .mockResolvedValueOnce(previousPeriodRows);
    const budgetQuery = {
      select: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([{ category: 'Food', amountPaise: 100000 }]),
    };
    const findBudgets = jest.spyOn(Budget, 'find').mockReturnValue(budgetQuery);

    const summary = await financialDataService.getFinancialSummary(
      testUserId,
      new Date('2026-03-15T12:00:00.000Z'),
    );

    expect(summary.currentMonth).toEqual(expect.objectContaining({
      month: 'March 2026',
      income: '₹2,000.00',
      expenses: '₹1,250.00',
      net: '₹750.00',
      transactionCount: 3,
    }));
    expect(summary.previousMonth.expenses).toBe('₹500.00');
    expect(summary.expenseChangeFromPreviousMonth).toEqual({
      amount: '₹750.00',
      direction: 'increase',
      percentage: '150.0%',
    });
    expect(summary.currentMonthBudgets).toEqual([{
      category: 'Food',
      limit: '₹1,000.00',
      spent: '₹250.00',
      remaining: '₹750.00',
      percentUsed: 25,
    }]);

    const currentMatch = aggregate.mock.calls[0][0][0].$match;
    expect(currentMatch.user.toString()).toBe(testUserId);
    expect(currentMatch.date.$gte.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    expect(currentMatch.date.$lt.toISOString()).toBe('2026-04-01T00:00:00.000Z');
    const budgetFilter = findBudgets.mock.calls[0][0];
    expect(budgetFilter.user.toString()).toBe(testUserId);
    expect(budgetFilter.month).toBe(3);
    expect(budgetFilter.year).toBe(2026);
    expect(budgetQuery.select).toHaveBeenCalledWith('category amountPaise -_id');
  });

  test('local model requests reject remote Ollama endpoints before sending data', async () => {
    process.env.OLLAMA_BASE_URL = 'https://api.example.com';
    global.fetch = jest.fn();

    await expect(ollamaService.generateAssistantResponse({
      message: 'question',
      history: [],
      userId: testUserId,
    }))
      .rejects.toThrow(/loopback address/i);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('an unavailable local AI service returns explicit setup guidance', async () => {
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
    global.fetch = jest.fn().mockRejectedValue(new TypeError('fetch failed'));

    await expect(ollamaService.generateAssistantResponse({
      message: 'question',
      history: [],
      userId: testUserId,
    }))
      .rejects.toMatchObject({
        statusCode: 503,
        expose: true,
        message: expect.stringMatching(/start ollama/i),
      });
  });

  test('explicit month comparison is routed to the comparison function', async () => {
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
    process.env.OLLAMA_MODEL = 'llama3.2';
    jest.spyOn(Transaction, 'aggregate')
      .mockResolvedValueOnce([
        { _id: { type: 'expense', category: 'Food' }, amountPaise: 125000, transactionCount: 3 },
      ])
      .mockResolvedValueOnce([
        { _id: { type: 'expense', category: 'Food' }, amountPaise: 100000, transactionCount: 2 },
      ]);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        prompt_eval_count: 40,
        eval_count: 20,
        total_duration: 1000000000,
        message: {
          role: 'assistant',
          content: 'This month you spent ₹1,250.00, compared with ₹1,000.00 last month: an increase of ₹250.00 (25.0%).',
        },
      }),
    });

    const reply = await ollamaService.generateAssistantResponse({
      message: 'Compare this month with last month',
      history: [],
      userId: testUserId,
    });

    expect(reply.reply).toMatch(/₹1,250\.00/);
    expect(reply.reply).toMatch(/₹1,000\.00/);
    expect(Transaction.aggregate).toHaveBeenCalledTimes(2);
    const [, options] = global.fetch.mock.calls[0];
    const request = JSON.parse(options.body);
    expect(request.messages.some((item) =>
      item.role === 'tool'
      && item.content.includes('compare_monthly_expenses')
      && item.content.includes('₹1,250.00')
    )).toBe(true);
  });

  test('local model calls an approved financial function before answering', async () => {
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
    process.env.OLLAMA_MODEL = 'llama3.2';
    const aggregate = jest.spyOn(Transaction, 'aggregate').mockResolvedValue([
      { _id: { type: 'expense', category: 'Food' }, amountPaise: 125000, transactionCount: 3 },
    ]);
    const budgetQuery = {
      select: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    };
    jest.spyOn(Budget, 'find').mockReturnValue(budgetQuery);
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          prompt_eval_count: 10,
          eval_count: 4,
          total_duration: 700000000,
          message: {
            role: 'assistant',
            content: '',
            tool_calls: [{
              function: {
                name: 'get_monthly_summary',
                arguments: {},
              },
            }],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          prompt_eval_count: 20,
          eval_count: 8,
          total_duration: 1000000000,
          message: { content: 'You spent ₹1,250.00 this month.' },
        }),
      });

    const reply = await ollamaService.generateAssistantResponse({
      message: 'How much did I spend this month?',
      history: [{ role: 'user', content: 'What do you know about my finances?' }],
      userId: testUserId,
    });

    expect(reply).toEqual({
      reply: 'You spent ₹1,250.00 this month.',
      usage: { requests: 2, promptTokens: 30, completionTokens: 12, durationMs: 1700 },
    });
    expect(aggregate).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:11434/api/chat');
    const firstRequest = JSON.parse(options.body);
    expect(firstRequest.messages[0].content).toMatch(/approved financial function/);
    expect(firstRequest.messages[1]).toEqual({ role: 'user', content: 'What do you know about my finances?' });
    expect(firstRequest.tools.map((tool) => tool.function.name)).toContain('get_monthly_summary');
    const secondRequest = JSON.parse(global.fetch.mock.calls[1][1].body);
    expect(secondRequest.messages.some((item) => item.role === 'tool' && item.content.includes('₹1,250.00'))).toBe(true);
  });
});
