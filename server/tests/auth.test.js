process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_taskora_jest_suite_123456';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_taskora_jest_suite_789012';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { User } = require('../models/User');
const { Task } = require('../models/Task');

const TEST_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/taskora_test_db';

describe('Authentication API (/api/auth)', () => {
  beforeAll(async () => {
    await connectDB(TEST_URI);
  });

  beforeEach(async () => {
    await Task.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await Task.deleteMany({});
    await User.deleteMany({});
    await disconnectDB();
  });

  const validUser = {
    name: 'Alice Johnson',
    email: 'Alice.Johnson@Example.com',
    password: 'Password1!',
    confirmPassword: 'Password1!',
  };

  test('registers a user, normalizes email, hashes password, and hides password in response', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.name).toBe('Alice Johnson');
    expect(res.body.data.user.email).toBe('alice.johnson@example.com');
    expect(res.body.data.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'alice.johnson@example.com' }).select(
      '+password'
    );
    expect(dbUser).not.toBeNull();
    expect(dbUser.password).not.toBe(validUser.password);
    expect(dbUser.password.startsWith('$2')).toBe(true);

    // Normal query excludes password by default
    const safeDbUser = await User.findById(dbUser._id);
    expect(safeDbUser.password).toBeUndefined();
  });

  test('rejects duplicate email registration (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const dup = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ALICE.JOHNSON@example.com' });

    expect(dup.statusCode).toBe(409);
    expect(dup.body.success).toBe(false);
    expect(dup.body.message).toMatch(/already exists/i);
  });

  test('rejects weak password and mismatched confirmPassword', async () => {
    const weak = await request(app).post('/api/auth/register').send({
      name: 'Weak Pass',
      email: 'weak@example.com',
      password: 'password',
      confirmPassword: 'password',
    });
    expect(weak.statusCode).toBe(400);
    expect(weak.body.success).toBe(false);

    const mismatch = await request(app).post('/api/auth/register').send({
      name: 'Mismatch Pass',
      email: 'mismatch@example.com',
      password: 'Password1!',
      confirmPassword: 'Password2!',
    });
    expect(mismatch.statusCode).toBe(400);
    expect(mismatch.body.success).toBe(false);
    expect(mismatch.body.message).toMatch(/do not match/i);
  });

  test('logs in with valid credentials, returns JWT with sub, and sets HttpOnly refresh cookie', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const userId = reg.body.data.user.id;

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'Password1!',
    });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.accessToken).toBeDefined();
    expect(loginRes.body.data.user.password).toBeUndefined();

    const decoded = jwt.verify(
      loginRes.body.data.accessToken,
      process.env.JWT_ACCESS_SECRET
    );
    expect(decoded.sub).toBe(userId);
    expect(decoded.type).toBe('access');

    const cookies = loginRes.headers['set-cookie'] || [];
    const refreshCookie = cookies.find((c) => c.startsWith('taskora_refresh='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toMatch(/HttpOnly/i);
    expect(refreshCookie).toMatch(/SameSite=Lax/i);
  });

  test('rejects invalid credentials (wrong password or unknown email)', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const wrongPw = await request(app).post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'WrongPassword1!',
    });
    expect(wrongPw.statusCode).toBe(401);
    expect(wrongPw.body.success).toBe(false);

    const unknown = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password1!',
    });
    expect(unknown.statusCode).toBe(401);
    expect(unknown.body.success).toBe(false);
  });

  test('supports /api/auth/me, /api/auth/refresh, and clears session on /api/auth/logout', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'alice.johnson@example.com',
      password: 'Password1!',
    });
    const accessToken = loginRes.body.data.accessToken;

    const meRes = await agent
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.user.email).toBe('alice.johnson@example.com');
    expect(meRes.body.data.user.password).toBeUndefined();

    // Refresh works via HttpOnly cookie
    const refreshRes = await agent.post('/api/auth/refresh');
    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeDefined();

    // Logout clears refresh cookie
    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.statusCode).toBe(200);

    // Refresh after logout must fail with 401
    const afterLogout = await agent.post('/api/auth/refresh');
    expect(afterLogout.statusCode).toBe(401);
  });

  test('rejects missing, invalid, and expired Bearer tokens on /api/auth/me', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const userId = reg.body.data.user.id;

    const missing = await request(app).get('/api/auth/me');
    expect(missing.statusCode).toBe(401);

    const malformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.real.token');
    expect(malformed.statusCode).toBe(401);

    const expiredToken = jwt.sign(
      { type: 'access' },
      process.env.JWT_ACCESS_SECRET,
      { subject: userId, expiresIn: -10 }
    );
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.statusCode).toBe(401);
    expect(expired.body.message).toMatch(/expired/i);
  });
});
