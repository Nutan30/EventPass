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

let server;
let organizerToken;
let leaderToken;
let memberToken;
let leaveMemberToken;
let eventId;
let teamId;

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
    .send({ name: 'Leader', email: 'leader@test.com', password: 'pass123' });
  const leaderLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'leader@test.com', password: 'pass123' });
  leaderToken = leaderLogin.body.data.token;

  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Member', email: 'member@test.com', password: 'pass123' });
  const memberLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'member@test.com', password: 'pass123' });
  memberToken = memberLogin.body.data.token;

  await request(server)
    .post('/api/auth/register')
    .send({ name: 'Leave Member', email: 'leave-member@test.com', password: 'pass123' });
  const leaveMemberLogin = await request(server)
    .post('/api/auth/login')
    .send({ email: 'leave-member@test.com', password: 'pass123' });
  leaveMemberToken = leaveMemberLogin.body.data.token;

  const res = await request(server)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Team Event',
      description: 'Team registration test',
      venue: 'Test Hall',
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      registrationDeadline: new Date(Date.now() + 43200000).toISOString(),
      capacity: 5,
      participationType: 'team',
      minTeamSize: 2,
      maxTeamSize: 4,
      fee: 0,
    });
  eventId = res.body.data.event._id;
});

beforeEach(async () => {
  await syncIndexes();
});

describe('Team API', () => {
  test('POST /api/events/:id/teams - create draft team', async () => {
    const res = await request(server)
      .post(`/api/events/${eventId}/teams`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ name: 'Alpha Team' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.team.inviteCode).toBeDefined();
    expect(res.body.data.team.status).toBe('draft');
    teamId = res.body.data.team._id;
  });

  test('POST /api/events/:id/teams - duplicate team name returns 409', async () => {
    const res = await request(server)
      .post(`/api/events/${eventId}/teams`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ name: 'Alpha Team' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('TEAM_NAME_TAKEN');
  });

  test('POST /api/teams/join - join by invite code', async () => {
    const createRes = await request(server)
      .post(`/api/events/${eventId}/teams`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ name: 'Beta Team' });
    const inviteCode = createRes.body.data.team.inviteCode;

    const res = await request(server)
      .post('/api/teams/join')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ inviteCode });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.team.members.length).toBe(2);
  });

  test('POST /api/teams/join - invalid invite code returns 404', async () => {
    const res = await request(server)
      .post('/api/teams/join')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ inviteCode: 'invalidcode' });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('INVALID_INVITE_CODE');
  });

  test('POST /api/teams/:id/submit - non-leader returns 403', async () => {
    const res = await request(server)
      .post(`/api/teams/${teamId}/submit`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/teams/:id/submit - team below minTeamSize returns 409', async () => {
    const createRes = await request(server)
      .post(`/api/events/${eventId}/teams`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ name: 'Small Team' });
    const smallTeamId = createRes.body.data.team._id;
    const res = await request(server)
      .post(`/api/teams/${smallTeamId}/submit`)
      .set('Authorization', `Bearer ${leaderToken}`);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('INVALID_TEAM_SIZE');
  });

  test('DELETE /api/teams/:id/members/me - leave draft team', async () => {
    const createRes = await request(server)
      .post(`/api/events/${eventId}/teams`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ name: 'Leave Team' });
    const leaveTeamId = createRes.body.data.team._id;
    const inviteCode = createRes.body.data.team.inviteCode;

    await request(server)
      .post('/api/teams/join')
      .set('Authorization', `Bearer ${leaveMemberToken}`)
      .send({ inviteCode });

    const res = await request(server)
      .delete(`/api/teams/${leaveTeamId}/members/me`)
      .set('Authorization', `Bearer ${leaveMemberToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

afterAll(async () => {
  await server.close();
  await stopMongoServer();
});

beforeEach(async () => {
  await syncIndexes();
});