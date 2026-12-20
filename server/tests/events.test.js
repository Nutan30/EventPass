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
let organizerId;
let studentToken;
let eventId;

beforeAll(async () => {
  await startMongoServer();
  await syncIndexes();
  server = app.listen(0);

  // Register and login organizer
  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Org', email: 'org@test.com', password: 'pass123', role: 'organizer' });
  const orgLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'org@test.com', password: 'pass123' });
  organizerToken = orgLogin.body.data.token;
  organizerId = orgLogin.body.data.user._id;

  // Register and login student
  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Std', email: 'std@test.com', password: 'pass123' });
  const stdLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'std@test.com', password: 'pass123' });
  studentToken = stdLogin.body.data.token;
});

afterAll(async () => {
  await server.close();
  await stopMongoServer();
});

beforeEach(async () => {
  await syncIndexes();
  // Create a fresh event before each test
  const res = await request(server)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Test Event',
      description: 'A test event',
      venue: 'Test Hall',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      registrationDeadline: new Date(Date.now() + 43200000).toISOString(),
      capacity: 10,
      participationType: 'individual',
      fee: 0,
    });
  eventId = res.body.data.event._id;
});

describe('Event API', () => {
  test('GET /api/events - public list returns events', async () => {
    const res = await request(server).get('/api/events');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.events)).toBe(true);
  });

  test('GET /api/events/:id - public detail returns event with seatsLeft', async () => {
    const res = await request(server).get(`/api/events/${eventId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event.seatsLeft).toBeDefined();
    expect(res.body.data.event.status).toBeDefined();
  });

  test('POST /api/events - non-organizer returns 403', async () => {
    const res = await request(server)
      .post('/api/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Student Event',
        description: 'x',
        venue: 'x',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        registrationDeadline: new Date(Date.now() + 43200000).toISOString(),
        capacity: 5,
        participationType: 'individual',
      });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('PUT /api/events/:id - owner can update', async () => {
    const res = await request(server)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ title: 'Updated Event' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event.title).toBe('Updated Event');
  });

  test('PUT /api/events/:id - non-owner returns 403', async () => {
    const res = await request(server)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Hacked' });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/events/:id/stats - owner can view stats', async () => {
    const res = await request(server)
      .get(`/api/events/${eventId}/stats`)
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.stats.capacity).toBe(10);
  });

  test('GET /api/events/:id/stats - non-owner returns 403', async () => {
    const res = await request(server)
      .get(`/api/events/${eventId}/stats`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('DELETE /api/events/:id - owner can delete', async () => {
    const res = await request(server)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${organizerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('DELETE /api/events/:id - non-owner returns 403', async () => {
    const res2 = await request(server)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Another Event',
        description: 'x',
        venue: 'x',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        registrationDeadline: new Date(Date.now() + 43200000).toISOString(),
        capacity: 5,
        participationType: 'individual',
        fee: 0,
      });
    const otherEventId = res2.body.data.event._id;
    const res = await request(server)
      .delete(`/api/events/${otherEventId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(403);
  });
});
