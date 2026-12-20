process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.MONGODB_URI = 'mongodb://localhost:27017/eventpass-test';
process.env.JWT_SECRET = 'test-secret-key-for-testing';
process.env.JWT_EXPIRES_IN = '1d';
process.env.BCRYPT_ROUNDS = '10';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '1000';

const request = require('supertest');
const app = require('../src/app');
const { startMongoServer, stopMongoServer, syncIndexes } = require('./setup');
const Event = require('../src/models/Event');

let server;
let organizerToken;
let studentToken;
let eventId;

beforeAll(async () => {
  await startMongoServer();
  await syncIndexes();
  server = app.listen(0);

  // Register organizer
  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Org', email: 'org@test.com', password: 'pass123', role: 'organizer' });
  const orgLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'org@test.com', password: 'pass123' });
  organizerToken = orgLogin.body.data.token;

  // Register student
  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Std', email: 'std@test.com', password: 'pass123' });
  const stdLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'std@test.com', password: 'pass123' });
  studentToken = stdLogin.body.data.token;

  // Create event with capacity 5
  const res = await request(server)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Capacity Test Event',
      description: 'Concurrency test event',
      venue: 'Test Hall',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      registrationDeadline: new Date(Date.now() + 43200000).toISOString(),
      capacity: 5,
      participationType: 'individual',
      fee: 0,
    });
  eventId = res.body.data.event._id;
});

afterAll(async () => {
  await server.close();
  await stopMongoServer();
});

beforeEach(async () => {
  await syncIndexes();
});

describe('Registration API', () => {
  test('POST /api/events/:id/register - student registers successfully', async () => {
    const res = await request(server)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.registration.ticketCode).toBeDefined();
    expect(res.body.data.registration.status).toBe('registered');
  });

  test('POST /api/events/:id/register - duplicate registration returns 409', async () => {
    // First registration
    await request(server)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    // Second registration for same event
    const res = await request(server)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('ALREADY_REGISTERED');
  });

  test('DELETE /api/events/:id/register - cancel registration releases seat', async () => {
    await request(server)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    const res = await request(server)
      .delete(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.registration.status).toBe('cancelled');
  });

  test('Concurrency: 20 simultaneous requests for 5 seats -> exactly 5 succeed, 15 EVENT_FULL', async () => {
    // Reset seatsTaken
    await Event.findByIdAndUpdate(eventId, { seatsTaken: 0 });

    const promises = [];
    for (let i = 0; i < 20; i++) {
      // Each request uses a unique email to register a unique user
      const email = `concurrent_user_${i}@test.com`;
      promises.push(
        request(server)
          .post('/api/auth/register')
          .send({ name: `User ${i}`, email, password: 'pass123' })
          .then((regRes) => {
            const token = regRes.body.data.token;
            return request(server)
              .post(`/api/events/${eventId}/register`)
              .set('Authorization', `Bearer ${token}`);
          })
      );
    }

    const results = await Promise.all(promises);
    const successCount = results.filter((r) => r.status === 201).length;
    const fullCount = results.filter((r) => r.status === 409 && r.body.code === 'EVENT_FULL').length;

    expect(successCount).toBe(5);
    expect(fullCount).toBe(15);
  });
});
