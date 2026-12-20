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
const Registration = require('../src/models/Registration');

let server;
let organizerToken;
let studentToken;
let eventId;
let ticketCode;

beforeAll(async () => {
  await startMongoServer();
  await syncIndexes();
  server = app.listen(0);

  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Org', email: 'org@test.com', password: 'pass123', role: 'organizer' });
  const orgLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'org@test.com', password: 'pass123' });
  organizerToken = orgLogin.body.data.token;

  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Std', email: 'std@test.com', password: 'pass123' });
  const stdLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'std@test.com', password: 'pass123' });
  studentToken = stdLogin.body.data.token;

  const eventRes = await request(server)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Check-in Event',
      description: 'Check-in test',
      venue: 'Test Hall',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      registrationDeadline: new Date(Date.now() + 172800000).toISOString(),
      capacity: 10,
      participationType: 'individual',
      fee: 0,
    });
  eventId = eventRes.body.data.event._id;

  const regRes = await request(server)
    .post(`/api/events/${eventId}/register`)
    .set('Authorization', `Bearer ${studentToken}`);
  ticketCode = regRes.body.data.registration.ticketCode;
});

afterAll(async () => {
  await server.close();
  await stopMongoServer();
});

beforeEach(async () => {
  await syncIndexes();
});

describe('Check-in API', () => {
  test('POST /api/checkin - valid scan returns 200', async () => {
    const res = await request(server)
      .post('/api/checkin')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.attendee).toBe('Std');
    expect(res.body.data.checkInAt).toBeDefined();
    expect(res.body.data.ticketCode).toBe(ticketCode);
  });

  test('POST /api/checkin - second scan returns 409 ALREADY_USED', async () => {
    await request(server)
      .post('/api/checkin')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode });
    const res = await request(server)
      .post('/api/checkin')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('ALREADY_USED');
  });

  test('POST /api/checkin - invalid ticket returns 404 INVALID_TICKET', async () => {
    const res = await request(server)
      .post('/api/checkin')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode: 'nonexistentcode' });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('INVALID_TICKET');
  });

  test('POST /api/checkin - non-owner organizer returns 403 NOT_YOUR_EVENT', async () => {
    await request(server)
      .post('/api/auth/register')
      .send({ name: 'Org2', email: 'org2@test.com', password: 'pass123', role: 'organizer' });
    const org2Login = await request(server)
      .post('/api/auth/login')
      .send({ email: 'org2@test.com', password: 'pass123' });
    const org2Token = org2Login.body.data.token;

    const event2Res = await request(server)
      .post('/api/events')
      .set('Authorization', `Bearer ${org2Token}`)
      .send({
        title: 'Org2 Event',
        description: 'x',
        venue: 'x',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        registrationDeadline: new Date(Date.now() + 172800000).toISOString(),
        capacity: 5,
        participationType: 'individual',
        fee: 0,
      });
    const event2Id = event2Res.body.data.event._id;

    const regRes = await request(server)
      .post(`/api/events/${event2Id}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    const org2TicketCode = regRes.body.data.registration.ticketCode;

    const res = await request(server)
      .post('/api/checkin')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode: org2TicketCode });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('NOT_YOUR_EVENT');
  });

  test('POST /api/checkin - cancelled ticket returns 409 CANCELLED', async () => {
    const eventRes = await request(server)
      .post('/api/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Cancel Test Event',
        description: 'x',
        venue: 'x',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        registrationDeadline: new Date(Date.now() + 172800000).toISOString(),
        capacity: 5,
        participationType: 'individual',
        fee: 0,
      });
    const cancelEventId = eventRes.body.data.event._id;

    const regRes = await request(server)
      .post(`/api/events/${cancelEventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    const cancelTicketCode = regRes.body.data.registration.ticketCode;

    await request(server)
      .delete(`/api/events/${cancelEventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);

    const res = await request(server)
      .post('/api/checkin')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ ticketCode: cancelTicketCode });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('CANCELLED');
  });
});