process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');

const TEST_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/taskora_test_db';

describe('Health Endpoint & MongoDB Connection', () => {
  beforeAll(async () => {
    await connectDB(TEST_URI);
  });

  afterAll(async () => {
    await disconnectDB();
  });

  test('connects successfully to MongoDB', () => {
    expect(mongoose.connection.readyState).toBe(1);
  });

  test('GET /api/health returns 200 with connected status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
    expect(res.body.data.timestamp).toBeDefined();
  });

  test('GET /api/nonexistent-route returns 404 JSON response', async () => {
    const res = await request(app).get('/api/nonexistent-route');

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });
});
