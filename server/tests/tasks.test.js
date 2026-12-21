process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_for_taskora_jest_suite_123456';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_for_taskora_jest_suite_789012';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { Task } = require('../models/Task');
const { User } = require('../models/User');

const TEST_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/taskora_test_db';

function daysFromTodayISO(offsetDays) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

async function registerAndLogin(name, email, password = 'Password1!') {
  await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
    confirmPassword: password,
  });

  const loginRes = await request(app).post('/api/auth/login').send({
    email,
    password,
  });

  return {
    token: loginRes.body.data.accessToken,
    user: loginRes.body.data.user,
  };
}

describe('Taskora Tasks REST API & Multi-User Isolation', () => {
  let userA;
  let userB;

  beforeAll(async () => {
    await connectDB(TEST_URI);
  });

  beforeEach(async () => {
    await Task.deleteMany({});
    await User.deleteMany({});
    userA = await registerAndLogin('User A', 'usera@example.com');
    userB = await registerAndLogin('User B', 'userb@example.com');
  });

  afterAll(async () => {
    await Task.deleteMany({});
    await User.deleteMany({});
    await disconnectDB();
  });

  describe('Authentication Protection', () => {
    test('rejects unauthenticated requests to all task endpoints with 401', async () => {
      const dummyId = new mongoose.Types.ObjectId().toString();

      expect((await request(app).get('/api/tasks')).statusCode).toBe(401);
      expect((await request(app).get('/api/tasks/stats')).statusCode).toBe(401);
      expect((await request(app).get(`/api/tasks/${dummyId}`)).statusCode).toBe(401);
      expect((await request(app).post('/api/tasks').send({ title: 'No auth' })).statusCode).toBe(401);
      expect((await request(app).put(`/api/tasks/${dummyId}`).send({ title: 'No auth' })).statusCode).toBe(401);
      expect((await request(app).patch(`/api/tasks/${dummyId}/status`).send({ status: 'Completed' })).statusCode).toBe(401);
      expect((await request(app).delete(`/api/tasks/${dummyId}`)).statusCode).toBe(401);
    });
  });

  describe('POST /api/tasks & Validation', () => {
    test('creates a task bound to req.user.id and ignores any forged body.owner', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          title: 'Build REST API Documentation',
          description: 'Document every Taskora endpoint.',
          priority: 'High',
          status: 'In Progress',
          category: 'Development',
          dueDate: daysFromTodayISO(5),
          owner: userB.user.id, // attempted spoofing!
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(String(res.body.data.owner)).toBe(userA.user.id);

      const inDb = await Task.findById(res.body.data._id);
      expect(String(inDb.owner)).toBe(userA.user.id);
    });

    test('rejects invalid title, enums, dates, and malformed JSON', async () => {
      const emptyTitle = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ title: '   ' });
      expect(emptyTitle.statusCode).toBe(400);

      const badPriority = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ title: 'Test', priority: 'Urgent' });
      expect(badPriority.statusCode).toBe(400);

      const badDate = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ title: 'Test', dueDate: '2026-02-30' });
      expect(badDate.statusCode).toBe(400);

      const badJson = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .set('Content-Type', 'application/json')
        .send('{"title": "broken"');
      expect(badJson.statusCode).toBe(400);
    });
  });

  describe('User-Specific Ownership Isolation (User A vs User B)', () => {
    let aTasks;
    let bTasks;

    beforeEach(async () => {
      // User A creates 3 tasks
      const a1 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          title: 'Alpha Dashboard UI',
          description: 'Alpha exclusive keyword zephyr',
          priority: 'High',
          status: 'Completed',
          category: 'Development',
          dueDate: daysFromTodayISO(-2),
        });
      const a2 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          title: 'Alpha Testing Suite',
          description: 'Verify Jest isolation',
          priority: 'High',
          status: 'Pending',
          category: 'Development',
          dueDate: daysFromTodayISO(-1), // overdue
        });
      const a3 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          title: 'Alpha Study Plan',
          description: 'Review Node streams',
          priority: 'Low',
          status: 'In Progress',
          category: 'Study',
          dueDate: daysFromTodayISO(3),
        });
      aTasks = [a1.body.data, a2.body.data, a3.body.data];

      // User B creates 2 tasks
      const b1 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userB.token}`)
        .send({
          title: 'Beta Secret Roadmap',
          description: 'Beta exclusive keyword obsidian',
          priority: 'Medium',
          status: 'Pending',
          category: 'Work',
          dueDate: daysFromTodayISO(2),
        });
      const b2 = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${userB.token}`)
        .send({
          title: 'Beta Launch Checklist',
          description: 'Final release steps',
          priority: 'High',
          status: 'Completed',
          category: 'Work',
          dueDate: daysFromTodayISO(0),
        });
      bTasks = [b1.body.data, b2.body.data];

      // Insert a legacy ownerless record directly in MongoDB to prove isolation
      await Task.collection.insertOne({
        title: 'Legacy Orphaned Task',
        description: 'No owner field',
        priority: 'Medium',
        status: 'Pending',
        category: 'Other',
        dueDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    test('User A sees only 3 tasks and User B sees only 2 tasks (legacy hidden)', async () => {
      const listA = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(listA.statusCode).toBe(200);
      expect(listA.body.data).toHaveLength(3);
      expect(listA.body.data.every((t) => String(t.owner) === userA.user.id)).toBe(true);

      const listB = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${userB.token}`);
      expect(listB.statusCode).toBe(200);
      expect(listB.body.data).toHaveLength(2);
      expect(listB.body.data.every((t) => String(t.owner) === userB.user.id)).toBe(true);
    });

    test('User A cannot retrieve, edit, change status of, or delete User B task by ID', async () => {
      const targetId = bTasks[0].id;

      const getRes = await request(app)
        .get(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(getRes.statusCode).toBe(404);

      const putRes = await request(app)
        .put(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ title: 'Hacked Title' });
      expect(putRes.statusCode).toBe(404);

      const patchRes = await request(app)
        .patch(`/api/tasks/${targetId}/status`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ status: 'Completed' });
      expect(patchRes.statusCode).toBe(404);

      const delRes = await request(app)
        .delete(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delRes.statusCode).toBe(404);

      // Confirm User B task is completely intact
      const verifyB = await request(app)
        .get(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(verifyB.statusCode).toBe(200);
      expect(verifyB.body.data.title).toBe('Beta Secret Roadmap');
      expect(verifyB.body.data.status).toBe('Pending');
    });

    test('Dashboard statistics are calculated strictly per user', async () => {
      const statsA = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(statsA.statusCode).toBe(200);
      expect(statsA.body.data.total).toBe(3);
      expect(statsA.body.data.completed).toBe(1);
      expect(statsA.body.data.pending).toBe(1);
      expect(statsA.body.data.inProgress).toBe(1);
      expect(statsA.body.data.overdue).toBe(1);
      expect(statsA.body.data.completionPercentage).toBe(33);

      const statsB = await request(app)
        .get('/api/tasks/stats')
        .set('Authorization', `Bearer ${userB.token}`);
      expect(statsB.statusCode).toBe(200);
      expect(statsB.body.data.total).toBe(2);
      expect(statsB.body.data.completed).toBe(1);
      expect(statsB.body.data.pending).toBe(1);
      expect(statsB.body.data.inProgress).toBe(0);
      expect(statsB.body.data.overdue).toBe(0);
      expect(statsB.body.data.completionPercentage).toBe(50);
    });

    test('Search, filter, and sort return only personal tasks', async () => {
      // User A searching for User B's unique keyword returns 0 tasks
      const crossSearch = await request(app)
        .get('/api/tasks?search=obsidian')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(crossSearch.statusCode).toBe(200);
      expect(crossSearch.body.data).toHaveLength(0);

      // Overdue filter returns only User A's overdue task
      const overdueA = await request(app)
        .get('/api/tasks?status=Overdue')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(overdueA.statusCode).toBe(200);
      expect(overdueA.body.data).toHaveLength(1);
      expect(overdueA.body.data[0].id).toBe(aTasks[1].id);

      // User B sees 0 overdue tasks
      const overdueB = await request(app)
        .get('/api/tasks?status=Overdue')
        .set('Authorization', `Bearer ${userB.token}`);
      expect(overdueB.statusCode).toBe(200);
      expect(overdueB.body.data).toHaveLength(0);

      // User A can sort their own tasks by due_asc
      const sortedA = await request(app)
        .get('/api/tasks?sort=due_asc')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(sortedA.statusCode).toBe(200);
      expect(sortedA.body.data.map((t) => t.title)).toEqual([
        'Alpha Dashboard UI',
        'Alpha Testing Suite',
        'Alpha Study Plan',
      ]);
    });

    test('User A can update, transition status, and delete their own task', async () => {
      const targetId = aTasks[1].id;

      const updated = await request(app)
        .put(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ title: 'Alpha Suite Updated' });
      expect(updated.statusCode).toBe(200);
      expect(updated.body.data.title).toBe('Alpha Suite Updated');

      const statusRes = await request(app)
        .patch(`/api/tasks/${targetId}/status`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ status: 'Completed' });
      expect(statusRes.statusCode).toBe(200);
      expect(statusRes.body.data.status).toBe('Completed');
      expect(statusRes.body.data.isOverdue).toBe(false);

      const delRes = await request(app)
        .delete(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delRes.statusCode).toBe(200);

      const verifyGone = await request(app)
        .get(`/api/tasks/${targetId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(verifyGone.statusCode).toBe(404);
    });
  });
});
