jest.mock('../models/Team');
jest.mock('../models/Event');
jest.mock('../models/Registration');
jest.mock('../utils/generateTicketCode', () => jest.fn());

const crypto = require('crypto');
const Team = require('../models/Team');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const generateTicketCode = require('../utils/generateTicketCode');
const teamService = require('./team.service');
let ticketCodeSequence = 0;

const makeEvent = (overrides = {}) => ({
  _id: 'event-1',
  participationType: 'team',
  minTeamSize: 2,
  maxTeamSize: 4,
  registrationDeadline: new Date(Date.now() + 60_000),
  ...overrides,
});

const makeTeam = (overrides = {}) => ({
  _id: 'team-1',
  event: 'event-1',
  leader: 'user-1',
  status: 'draft',
  members: [{ user: 'user-1' }, { user: 'user-2' }],
  ...overrides,
});

beforeEach(() => {
  jest.resetAllMocks();
  ticketCodeSequence = 0;
  generateTicketCode.mockImplementation(() => `ticket-code-${ticketCodeSequence++}`);
});

describe('createTeam', () => {
  test('returns 409 when the event/name unique index reports a duplicate', async () => {
    Event.findById.mockResolvedValue(makeEvent());
    Team.create.mockRejectedValue({
      code: 11000,
      keyPattern: { event: 1, name: 1 },
    });

    await expect(teamService.createTeam('user-1', 'event-1', 'Team Name'))
      .rejects.toMatchObject({ statusCode: 409, code: 'TEAM_NAME_TAKEN' });
  });

  test('retries invite code collisions', async () => {
    Event.findById.mockResolvedValue(makeEvent());
    const randomBytes = jest.spyOn(crypto, 'randomBytes');
    // generateInviteCode returns crypto.randomBytes(8).toString('hex')
    randomBytes.mockReturnValueOnce(Buffer.from('4a1b2c3d', 'hex'));
    randomBytes.mockReturnValueOnce(Buffer.from('5e6f7a8b', 'hex'));
    Team.create
      .mockRejectedValueOnce({ code: 11000, keyPattern: { inviteCode: 1 } })
      .mockResolvedValueOnce(makeTeam());

    await teamService.createTeam('user-1', 'event-1', 'Team Name');

    expect(Team.create).toHaveBeenCalledTimes(2);
    // inviteCode is the .toString('hex') result, not the raw buffer
    expect(Team.create.mock.calls[0][0].inviteCode).toBe('4a1b2c3d');
    expect(Team.create.mock.calls[1][0].inviteCode).toBe('5e6f7a8b');
    randomBytes.mockRestore();
  });
});

describe('joinTeam', () => {
  test('rejects invalid invite codes', async () => {
    Team.findOne.mockResolvedValue(null);
    await expect(teamService.joinTeam('user-2', 'bad-code'))
      .rejects.toMatchObject({ statusCode: 404, code: 'INVALID_INVITE_CODE' });
  });

  test('rejects non-draft teams', async () => {
    Team.findOne.mockResolvedValue(makeTeam({ status: 'registered' }));
    await expect(teamService.joinTeam('user-3', 'invite'))
      .rejects.toMatchObject({ statusCode: 409, code: 'TEAM_NOT_DRAFT' });
  });

  test('rejects teams at maxTeamSize', async () => {
    Team.findOne.mockResolvedValue(makeTeam({
      members: [{ user: 'user-1' }, { user: 'user-2' }, { user: 'user-3' }, { user: 'user-4' }],
    }));
    Event.findById.mockResolvedValue(makeEvent());
    await expect(teamService.joinTeam('user-5', 'invite'))
      .rejects.toMatchObject({ statusCode: 409, code: 'TEAM_FULL' });
  });

  test('rejects users already in another team or active registration', async () => {
    Team.findOne
      .mockResolvedValueOnce(makeTeam())
      .mockResolvedValueOnce(makeTeam({ _id: 'other-team' }));
    Event.findById.mockResolvedValue(makeEvent());
    await expect(teamService.joinTeam('user-3', 'invite'))
      .rejects.toMatchObject({ statusCode: 409, code: 'ALREADY_IN_TEAM' });

    Team.findOne
      .mockResolvedValueOnce(makeTeam())
      .mockResolvedValueOnce(null);
    Registration.findOne.mockResolvedValue({ _id: 'registration-1' });
    await expect(teamService.joinTeam('user-3', 'invite'))
      .rejects.toMatchObject({ statusCode: 409, code: 'ALREADY_REGISTERED' });
  });

  test('uses an atomic capacity and draft check when adding a member', async () => {
    Team.findOne.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent());
    Team.findOneAndUpdate.mockResolvedValue(makeTeam({ members: [{ user: 'user-1' }, { user: 'user-2' }, { user: 'user-3' }] }));
    Team.findOne.mockResolvedValueOnce(makeTeam()).mockResolvedValueOnce(null);
    Registration.findOne.mockResolvedValue(null);

    await teamService.joinTeam('user-3', 'invite');

    expect(Team.findOneAndUpdate.mock.calls[0][0]).toMatchObject({
      status: 'draft',
      $expr: { $lt: [{ $size: '$members' }, 4] },
    });
  });
});

describe('leaveTeam', () => {
  test('rejects leaving a non-draft team', async () => {
    Team.findById.mockResolvedValue(makeTeam({ status: 'registered' }));
    await expect(teamService.leaveTeam('user-1', 'team-1'))
      .rejects.toMatchObject({ statusCode: 409, code: 'TEAM_NOT_DRAFT' });
  });
});

describe('submitTeam', () => {
  test('returns 403 when a non-leader submits', async () => {
    Team.findById.mockResolvedValue(makeTeam());
    await expect(teamService.submitTeam('user-2', 'team-1'))
      .rejects.toMatchObject({ statusCode: 403, code: 'TEAM_LEADER_REQUIRED' });
  });

  test('rejects size outside the event range and closed deadlines', async () => {
    Team.findById.mockResolvedValue(makeTeam({ members: [{ user: 'user-1' }] }));
    Event.findById.mockResolvedValue(makeEvent());
    await expect(teamService.submitTeam('user-1', 'team-1'))
      .rejects.toMatchObject({ statusCode: 409, code: 'INVALID_TEAM_SIZE' });

    Team.findById.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent({ registrationDeadline: new Date(Date.now() - 1) }));
    await expect(teamService.submitTeam('user-1', 'team-1'))
      .rejects.toMatchObject({ statusCode: 409, code: 'REGISTRATION_CLOSED' });
  });

  test('claims one seat atomically and creates one unique ticket per member', async () => {
    Team.findById.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent());
    Event.findOneAndUpdate.mockResolvedValue({ _id: 'event-1' });
    Registration.create
      .mockResolvedValueOnce({ _id: 'registration-1' })
      .mockResolvedValueOnce({ _id: 'registration-2' });
    Team.findOneAndUpdate.mockResolvedValue(makeTeam({ status: 'registered' }));

    await teamService.submitTeam('user-1', 'team-1');

    expect(Event.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ $expr: { $lt: ['$seatsTaken', '$capacity'] } }),
      { $inc: { seatsTaken: 1 } },
      { new: true }
    );
    expect(Registration.create).toHaveBeenCalledTimes(2);
    expect(Registration.create.mock.calls.map(([ticket]) => ticket.ticketCode))
      .toEqual(['ticket-code-0', 'ticket-code-1']);
    expect(generateTicketCode).toHaveBeenCalledTimes(2);
  });

  test('deletes created member tickets and releases exactly one seat on insertion failure', async () => {
    Team.findById.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent());
    Event.findOneAndUpdate
      .mockResolvedValueOnce({ _id: 'event-1' })
      .mockResolvedValueOnce({ _id: 'event-1' });
    Registration.create
      .mockResolvedValueOnce({ _id: 'registration-1' })
      .mockRejectedValueOnce(new Error('insert failed'));
    Registration.deleteMany.mockResolvedValue({ deletedCount: 1 });

    await expect(teamService.submitTeam('user-1', 'team-1')).rejects.toThrow('insert failed');

    expect(Registration.deleteMany).toHaveBeenCalledWith({ _id: { $in: ['registration-1'] } });
    expect(Event.findOneAndUpdate).toHaveBeenLastCalledWith(
      { _id: 'event-1', seatsTaken: { $gt: 0 } },
      { $inc: { seatsTaken: -1 } }
    );
    expect(Event.findOneAndUpdate).toHaveBeenCalledTimes(2);
  });

  test('does not release the event seat when registration rollback is incomplete', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    Team.findById.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent());
    Event.findOneAndUpdate.mockResolvedValueOnce({ _id: 'event-1' });
    Registration.create
      .mockResolvedValueOnce({ _id: 'registration-1' })
      .mockRejectedValueOnce(new Error('insert failed'));
    Registration.deleteMany.mockResolvedValue({ deletedCount: 0 });

    await expect(teamService.submitTeam('user-1', 'team-1')).rejects.toMatchObject({
      statusCode: 500,
      code: 'TEAM_ROLLBACK_FAILED',
    });

    expect(Event.findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledWith(
      '[CRITICAL] Failed to delete team registrations during rollback; event seat was not released',
      expect.any(Error)
    );
    consoleError.mockRestore();
  });

  test('returns 409 with no tickets created when seat claim matches no event', async () => {
    Team.findById.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent());
    Event.findOneAndUpdate.mockResolvedValueOnce(null).mockResolvedValueOnce(null);

    await expect(teamService.submitTeam('user-1', 'team-1')).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_FULL',
    });

    expect(Event.findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(Registration.create).not.toHaveBeenCalled();
  });

  test('rollback when marking the team registered fails', async () => {
    Team.findById.mockResolvedValue(makeTeam());
    Event.findById.mockResolvedValue(makeEvent());
    Event.findOneAndUpdate
      .mockResolvedValueOnce({ _id: 'event-1' })
      .mockResolvedValueOnce({ _id: 'event-1' }); // seat claim and rollback release succeed
    Registration.create
      .mockResolvedValueOnce({ _id: 'registration-1' })
      .mockResolvedValueOnce({ _id: 'registration-2' });
    Registration.deleteMany.mockResolvedValue({ deletedCount: 2 });
    Team.findOneAndUpdate.mockResolvedValueOnce(null);

    await expect(teamService.submitTeam('user-1', 'team-1')).rejects.toThrow();

    // The seat claim and compensating release should both complete.
    expect(Event.findOneAndUpdate).toHaveBeenCalledTimes(2);
    // Registration.deleteMany should have been called to roll back the created tickets
    expect(Registration.deleteMany).toHaveBeenCalledWith({ _id: { $in: ['registration-1', 'registration-2'] } });
  });
});
