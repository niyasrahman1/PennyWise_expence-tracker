process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-at-least-32-characters';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-that-is-at-least-32-characters';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const Transaction = require('../models/transaction');
const Budget = require('../models/budget');
const User = require('../models/user');

const testUserId = '507f1f77bcf86cd799439011';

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

describe('API security foundation', () => {
  test('health endpoint confirms the API is available', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  test('AI chat endpoints are no longer available', async () => {
    const [chatResponse, historyResponse] = await Promise.all([
      request(app).post('/api/ai/chat').send({ message: 'Hello' }),
      request(app).get('/api/ai/chats'),
    ]);

    expect(chatResponse.status).toBe(404);
    expect(historyResponse.status).toBe(404);
  });

  test('protected profile route rejects requests without an access token', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/authentication required/i);
  });

  test('registration rejects malformed input before reaching the database', async () => {
    const response = await request(app).post('/api/auth/register').set('Origin', process.env.CLIENT_ORIGIN).send({
      name: 'J',
      email: 'not-an-email',
      password: 'short',
    });
    expect(response.status).toBe(400);
    expect(response.body.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'email' }),
      expect.objectContaining({ field: 'password' }),
    ]));
  });

  test('cookie-backed authentication rejects an untrusted browser origin', async () => {
    const response = await request(app).post('/api/auth/refresh').set('Origin', 'https://untrusted.example');
    expect(response.status).toBe(403);
  });

  test('production auth requests allow the configured origin when it has a trailing slash', async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousClientOrigin = process.env.CLIENT_ORIGIN;
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_ORIGIN = 'https://penny-wise-expence-tracker-three.vercel.app/';

    try {
      const response = await request(app)
        .post('/api/auth/refresh')
        .set('Origin', 'https://penny-wise-expence-tracker-three.vercel.app');

      expect(response.status).toBe(401);
      expect(response.headers['access-control-allow-origin']).toBe('https://penny-wise-expence-tracker-three.vercel.app');
    } finally {
      process.env.NODE_ENV = previousNodeEnv;
      process.env.CLIENT_ORIGIN = previousClientOrigin;
    }
  });

  test('local Vite origins using loopback IPs and alternate ports are allowed in development', async () => {
    const response = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://127.0.0.1:5187');
    expect(response.status).toBe(401);
  });
});

describe('money schemas', () => {
  test('transaction amounts use positive integer paise', async () => {
    const transaction = new Transaction({
      user: '507f1f77bcf86cd799439011',
      type: 'expense',
      category: 'Food',
      amountPaise: 12550,
    });
    await expect(transaction.validate()).resolves.toBeUndefined();
    transaction.amountPaise = 125.5;
    await expect(transaction.validate()).rejects.toMatchObject({
      errors: { amountPaise: expect.anything() },
    });
  });

  describe('transactions API', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    test('transaction endpoints require an authenticated user', async () => {
      const response = await request(app).get('/api/transactions');
      expect(response.status).toBe(401);
    });

    test('categories and budgets are protected', async () => {
      const [categoriesResponse, budgetsResponse] = await Promise.all([
        request(app).get('/api/categories'),
        request(app).get('/api/budgets'),
      ]);
      expect(categoriesResponse.status).toBe(401);
      expect(budgetsResponse.status).toBe(401);
    });

    test('category list returns the supported transaction categories', async () => {
      authenticateTestUser();
      const response = await request(app)
        .get('/api/categories')
        .set('Authorization', `Bearer ${accessToken()}`);

      expect(response.status).toBe(200);
      expect(response.body.categories.expense).toContain('Food');
      expect(response.body.categories.income).toContain('Salary');
    });

    test('listing transactions filters by the authenticated user', async () => {
      authenticateTestUser();
      const records = [{ _id: 'transaction-id', category: 'Food' }];
      jest.spyOn(Transaction, 'find').mockReturnValue({
        sort: jest.fn().mockResolvedValue(records),
      });

      const response = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${accessToken()}`);

      expect(response.status).toBe(200);
      expect(response.body.transactions).toEqual(records);
      expect(Transaction.find).toHaveBeenCalledWith({ user: testUserId });
    });

    test('creating a transaction saves it for the authenticated user', async () => {
      authenticateTestUser();
      const transaction = { _id: 'transaction-id', user: testUserId, category: 'Food' };
      const create = jest.spyOn(Transaction, 'create').mockResolvedValue(transaction);

      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({
          type: 'expense',
          category: ' Food ',
          amountPaise: 12550,
          user: '507f1f77bcf86cd799439012',
        });

      expect(response.status).toBe(201);
      expect(create).toHaveBeenCalledWith({
        user: testUserId,
        type: 'expense',
        category: 'Food',
        amountPaise: 12550,
        note: '',
      });
    });

    test('creating a transaction rejects invalid amounts', async () => {
      authenticateTestUser();
      const create = jest.spyOn(Transaction, 'create');

      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({ type: 'expense', category: 'Food', amountPaise: 0 });

      expect(response.status).toBe(400);
      expect(create).not.toHaveBeenCalled();
    });

    test('updating a transaction is scoped to the authenticated user', async () => {
      authenticateTestUser();
      jest.spyOn(Transaction, 'findOne').mockResolvedValue({ type: 'expense', category: 'Food' });
      const transaction = { _id: 'transaction-id', category: 'Food', amountPaise: 14000 };
      const update = jest.spyOn(Transaction, 'findOneAndUpdate').mockResolvedValue(transaction);

      const response = await request(app)
        .put('/api/transactions/transaction-id')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({ amountPaise: 14000 });

      expect(response.status).toBe(200);
      expect(update).toHaveBeenCalledWith(
        { _id: 'transaction-id', user: testUserId },
        { amountPaise: 14000 },
        { new: true, runValidators: true },
      );
    });

    test('transaction category must match its type', async () => {
      authenticateTestUser();
      const create = jest.spyOn(Transaction, 'create');

      const response = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken()}`)
        .send({ type: 'income', category: 'Rent', amountPaise: 10000 });

      expect(response.status).toBe(400);
      expect(create).not.toHaveBeenCalled();
    });

    test('deleting a transaction is scoped to the authenticated user', async () => {
      authenticateTestUser();
      const remove = jest.spyOn(Transaction, 'findOneAndDelete').mockResolvedValue({ _id: 'transaction-id' });

      const response = await request(app)
        .delete('/api/transactions/transaction-id')
        .set('Authorization', `Bearer ${accessToken()}`);

      expect(response.status).toBe(204);
      expect(remove).toHaveBeenCalledWith({ _id: 'transaction-id', user: testUserId });
    });
  });

  test('budgets reject categories that are not expenses', async () => {
    authenticateTestUser();
    const save = jest.spyOn(Budget, 'findOneAndUpdate');

    const response = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${accessToken()}`)
      .send({ category: 'Salary', amountPaise: 100000, month: 11, year: 2026 });

    expect(response.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  test('budget listing includes the authenticated user’s category spending', async () => {
    authenticateTestUser();
    const record = {
      category: 'Food',
      amountPaise: 100000,
      toObject: () => ({ _id: 'budget-id', category: 'Food', amountPaise: 100000 }),
    };
    jest.spyOn(Budget, 'find').mockReturnValue({
      sort: jest.fn().mockResolvedValue([record]),
    });
    const aggregate = jest.spyOn(Transaction, 'aggregate').mockResolvedValue([
      { _id: 'Food', spentPaise: 25000 },
    ]);

    const response = await request(app)
      .get('/api/budgets?month=11&year=2026')
      .set('Authorization', `Bearer ${accessToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.budgets).toEqual([
      expect.objectContaining({ category: 'Food', amountPaise: 100000, spentPaise: 25000 }),
    ]);
    expect(aggregate).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        $match: expect.objectContaining({ user: expect.anything(), type: 'expense' }),
      }),
    ]));
    jest.restoreAllMocks();
  });

  test('budget category and calendar period have a unique compound index', () => {
    const index = Budget.schema.indexes().find(([fields]) => (
      fields.user === 1 && fields.category === 1 && fields.month === 1 && fields.year === 1
    ));
    expect(index).toBeDefined();
    expect(index[1].unique).toBe(true);
  });
});
