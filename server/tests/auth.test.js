process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.MONGODB_URI = 'mongodb://localhost:27017/eventpass-test';
process.env.JWT_SECRET = 'test-secret-key-for-testing';
process.env.JWT_EXPIRES_IN = '1d';
process.env.BCRYPT_ROUNDS = '10';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '100';

const request = require('supertest');
const app = require('../src/app');
const { startMongoServer, stopMongoServer, syncIndexes } = require('./setup');
const User = require('../src/models/User');

let server;
let organizerToken;
let studentToken;
let organizerId;
let studentId;

beforeAll(async () => {
  await startMongoServer();
  await syncIndexes();
  server = app.listen(0);
});

afterAll(async () => {
  await server.close();
  await stopMongoServer();
});

beforeEach(async () => {
  await syncIndexes();
});

describe('Auth API', () => {
  test('POST /api/auth/register - student registers successfully', async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Test Student',
        email: 'student@test.com',
        password: 'password123',
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('student@test.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    studentId = res.body.data.user._id;
  });

  test('POST /api/auth/register - organizer registers successfully', async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Test Organizer',
        email: 'organizer@test.com',
        password: 'password123',
        role: 'organizer',
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('organizer');
    organizerId = res.body.data.user._id;
  });

  test('POST /api/auth/register - duplicate email returns 409', async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate',
        email: 'student@test.com',
        password: 'password123',
      });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('EMAIL_EXISTS');
  });

  test('POST /api/auth/login - valid credentials', async () => {
    const res = await request(server)
      .post('/api/auth/login')
      .send({ email: 'student@test.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    studentToken = res.body.data.token;
  });

  test('POST /api/auth/login - organizer login', async () => {
    const res = await request(server)
      .post('/api/auth/login')
      .send({ email: 'organizer@test.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    organizerToken = res.body.data.token;
  });

  test('POST /api/auth/login - invalid password returns 401', async () => {
    const res = await request(server)
      .post('/api/auth/login')
      .send({ email: 'student@test.com', password: 'wrongpassword' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me - with valid token returns user without passwordHash', async () => {
    const res = await request(server)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('student@test.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('GET /api/auth/me - without token returns 401', async () => {
    const res = await request(server).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
