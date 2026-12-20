const generateInviteCode = require('../utils/generateInviteCode');
const generateTicketCode = require('../utils/generateTicketCode');
const Team = require('../models/Team');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');

const ACTIVE_REGISTRATION_STATUSES = ['pending_payment', 'registered', 'checked_in'];
const INVITE_CODE_ATTEMPTS = 5;

const isDuplicateFor = (err, field) =>
  err && err.code === 11000 && (
    err.keyPattern && Object.prototype.hasOwnProperty.call(err.keyPattern, field)
    || err.keyValue && Object.prototype.hasOwnProperty.call(err.keyValue, field)
    || String(err.message).includes(field)
  );

const getEvent = async (eventId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }
  return event;
};

const createTeam = async (userId, eventId, name) => {
  const event = await getEvent(eventId);
  if (event.participationType !== 'team') {
    throw new ApiError(409, 'This event does not accept team registrations', 'TEAM_REGISTRATION_UNAVAILABLE');
  }
  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
    throw new ApiError(400, 'Team name must be between 2 and 60 characters', 'INVALID_TEAM_NAME');
  }

  for (let attempt = 0; attempt < INVITE_CODE_ATTEMPTS; attempt += 1) {
    try {
      return await Team.create({
        event: eventId,
        name: name.trim(),
        leader: userId,
        members: [{ user: userId }],
        inviteCode: generateInviteCode(),
        status: 'draft',
      });
    } catch (err) {
      if (isDuplicateFor(err, 'event') || isDuplicateFor(err, 'name')) {
        throw new ApiError(409, 'A team with this name already exists for the event', 'TEAM_NAME_TAKEN');
      }
      if (isDuplicateFor(err, 'inviteCode') && attempt < INVITE_CODE_ATTEMPTS - 1) {
        continue;
      }
      if (isDuplicateFor(err, 'inviteCode')) {
        throw new ApiError(503, 'Could not generate a unique invite code', 'INVITE_CODE_GENERATION_FAILED');
      }
      throw err;
    }
  }
  throw new ApiError(503, 'Could not generate a unique invite code', 'INVITE_CODE_GENERATION_FAILED');
};

const joinTeam = async (userId, inviteCode) => {
  if (typeof inviteCode !== 'string' || !inviteCode.trim()) {
    throw new ApiError(400, 'A valid invite code is required', 'INVALID_INVITE_CODE');
  }
  const team = await Team.findOne({ inviteCode: inviteCode.trim() });
  if (!team) {
    throw new ApiError(404, 'Invalid invite code', 'INVALID_INVITE_CODE');
  }
  if (team.status !== 'draft') {
    throw new ApiError(409, 'This team is not accepting members', 'TEAM_NOT_DRAFT');
  }
  const event = await getEvent(team.event);
  const maxTeamSize = event.maxTeamSize;
  if (!Number.isInteger(maxTeamSize) || maxTeamSize < 1) {
    throw new ApiError(409, 'Event team size limits are not configured', 'TEAM_SIZE_NOT_CONFIGURED');
  }
  if (team.members.length >= maxTeamSize) {
    throw new ApiError(409, 'Team has reached its maximum size', 'TEAM_FULL');
  }

  const alreadyInTeam = await Team.findOne({
    event: team.event,
    'members.user': userId,
    status: { $in: ['draft', 'registered'] },
  });
  if (alreadyInTeam) {
    throw new ApiError(409, 'You are already in a team for this event', 'ALREADY_IN_TEAM');
  }

  const activeRegistration = await Registration.findOne({
    event: team.event,
    user: userId,
    status: { $in: ACTIVE_REGISTRATION_STATUSES },
  });
  if (activeRegistration) {
    throw new ApiError(409, 'You already have an active registration for this event', 'ALREADY_REGISTERED');
  }

  const updatedTeam = await Team.findOneAndUpdate(
    {
      _id: team._id,
      status: 'draft',
      'members.user': { $ne: userId },
      $expr: { $lt: [{ $size: '$members' }, maxTeamSize] },
    },
    { $push: { members: { user: userId } } },
    { new: true }
  );
  if (!updatedTeam) {
    const currentTeam = await Team.findById(team._id);
    if (!currentTeam || currentTeam.status !== 'draft') {
      throw new ApiError(409, 'This team is not accepting members', 'TEAM_NOT_DRAFT');
    }
    if (currentTeam.members.length >= maxTeamSize) {
      throw new ApiError(409, 'Team has reached its maximum size', 'TEAM_FULL');
    }
    throw new ApiError(409, 'You are already in this team', 'ALREADY_IN_TEAM');
  }
  return updatedTeam;
};

const leaveTeam = async (userId, teamId) => {
  const team = await Team.findById(teamId);
  if (!team) {
    throw new ApiError(404, 'Team not found', 'TEAM_NOT_FOUND');
  }
  if (team.status !== 'draft') {
    throw new ApiError(409, 'Members can only leave a draft team', 'TEAM_NOT_DRAFT');
  }
  if (!team.members.some((member) => member.user.toString() === userId.toString())) {
    throw new ApiError(404, 'You are not a member of this team', 'TEAM_MEMBERSHIP_NOT_FOUND');
  }

  if (team.leader.toString() === userId.toString()) {
    const nextLeader = team.members.find((member) => member.user.toString() !== userId.toString());
    if (!nextLeader) {
      await Team.deleteOne({ _id: teamId, status: 'draft', leader: userId });
      return { deleted: true };
    }
    const updatedTeam = await Team.findOneAndUpdate(
      { _id: teamId, status: 'draft', leader: userId },
      {
        $set: { leader: nextLeader.user },
        $pull: { members: { user: userId } },
      },
      { new: true }
    );
    if (!updatedTeam) {
      throw new ApiError(409, 'Team changed while leaving; try again', 'TEAM_CHANGED');
    }
    return { team: updatedTeam };
  }

  const updatedTeam = await Team.findOneAndUpdate(
    { _id: teamId, status: 'draft', 'members.user': userId },
    { $pull: { members: { user: userId } } },
    { new: true }
  );
  if (!updatedTeam) {
    throw new ApiError(409, 'Team changed while leaving; try again', 'TEAM_CHANGED');
  }
  return { team: updatedTeam };
};

const rollbackSubmission = async (teamId, eventId, createdRegistrations, originalError) => {
  try {
    if (createdRegistrations.length) {
      try {
        const deletion = await Registration.deleteMany({ _id: { $in: createdRegistrations } });
        if (deletion.deletedCount !== createdRegistrations.length) {
          throw new Error(
            `Expected to delete ${createdRegistrations.length} team registrations; deleted ${deletion.deletedCount}`
          );
        }
      } catch (deleteError) {
        console.error(
          '[CRITICAL] Failed to delete team registrations during rollback; event seat was not released',
          deleteError
        );
        const rollbackError = new ApiError(
          500,
          'Team submission rollback failed; registrations may remain and the event seat was not released',
          'TEAM_ROLLBACK_FAILED'
        );
        rollbackError.cause = deleteError;
        throw rollbackError;
      }
    }
    const releasedEvent = await Event.findOneAndUpdate(
      { _id: eventId, seatsTaken: { $gt: 0 } },
      { $inc: { seatsTaken: -1 } }
    );
    if (!releasedEvent) {
      throw new Error('Could not release the reserved event seat');
    }
    throw originalError;
  } catch (rollbackError) {
    if (rollbackError === originalError) {
      throw originalError;
    }
    rollbackError.cause = originalError;
    throw rollbackError;
  }
};

const submitTeam = async (userId, teamId) => {
  const team = await Team.findById(teamId);
  if (!team) {
    throw new ApiError(404, 'Team not found', 'TEAM_NOT_FOUND');
  }
  if (team.leader.toString() !== userId.toString()) {
    throw new ApiError(403, 'Only the team leader can submit the team', 'TEAM_LEADER_REQUIRED');
  }
  if (team.status !== 'draft') {
    throw new ApiError(409, 'Only draft teams can be submitted', 'TEAM_NOT_DRAFT');
  }

  const event = await getEvent(team.event);
  if (
    !Number.isInteger(event.minTeamSize)
    || !Number.isInteger(event.maxTeamSize)
    || event.minTeamSize < 1
    || event.maxTeamSize < event.minTeamSize
  ) {
    throw new ApiError(409, 'Event team size limits are not configured', 'TEAM_SIZE_NOT_CONFIGURED');
  }
  if (team.members.length < event.minTeamSize || team.members.length > event.maxTeamSize) {
    throw new ApiError(409, 'Team size is outside the allowed range', 'INVALID_TEAM_SIZE');
  }

  const now = new Date();
  if (new Date(event.registrationDeadline) <= now) {
    throw new ApiError(409, 'Registration deadline has passed', 'REGISTRATION_CLOSED');
  }

  const claimedEvent = await Event.findOneAndUpdate(
    {
      _id: team.event,
      registrationDeadline: { $gt: now },
      $expr: { $lt: ['$seatsTaken', '$capacity'] },
    },
    { $inc: { seatsTaken: 1 } },
    { new: true }
  );
  if (!claimedEvent) {
    throw new ApiError(409, 'Event is full or registration is closed', 'EVENT_FULL');
  }

  const createdRegistrations = [];
  try {
    for (const member of team.members) {
      const registration = await Registration.create({
        event: team.event,
        user: member.user,
        team: team._id,
        ticketCode: generateTicketCode(),
        status: 'registered',
      });
      createdRegistrations.push(registration._id);
    }

    const updatedTeam = await Team.findOneAndUpdate(
      {
        _id: teamId,
        status: 'draft',
        members: { $size: team.members.length },
        'members.user': { $all: team.members.map((member) => member.user) },
      },
      { $set: { status: 'registered' } },
      { new: true }
    );
    if (!updatedTeam) {
      throw new ApiError(409, 'Team changed while submitting; try again', 'TEAM_CHANGED');
    }
    return { team: updatedTeam, registrations: createdRegistrations };
  } catch (err) {
    return rollbackSubmission(teamId, team.event, createdRegistrations, err);
  }
};

const getMyTeam = async (userId, eventId) => {
  const team = await Team.findOne({
    event: eventId,
    'members.user': userId,
    status: { $in: ['draft', 'registered'] },
  });
  return team || null;
};

module.exports = { createTeam, joinTeam, leaveTeam, submitTeam, getMyTeam };
