const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');

const EVENT_UPDATE_ALLOWLIST = [
  'title',
  'description',
  'venue',
  'startsAt',
  'registrationDeadline',
  'capacity',
  'participationType',
  'minTeamSize',
  'maxTeamSize',
  'fee',
  'feeType',
];

const createEvent = async (eventData, organizerId) => {
  const event = await Event.create({ ...eventData, createdBy: organizerId });
  return event;
};

const getEvents = async (query) => {
  const { q } = query;
  const filter = {};
  if (q) {
    filter.$text = { $search: q };
  }
  const events = await Event.find(filter).sort({ startsAt: 1 });
  return events.map((e) => ({
    ...e.toObject(),
    seatsLeft: e.capacity - e.seatsTaken,
    status: e.seatsTaken >= e.capacity ? 'full' : 'open',
  }));
};

const getEventById = async (eventId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }
  return {
    ...event.toObject(),
    seatsLeft: event.capacity - event.seatsTaken,
    status: event.seatsTaken >= event.capacity ? 'full' : 'open',
  };
};

const updateEvent = async (eventId, updateData, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }
  if (event.createdBy.toString() !== userId) {
    throw new ApiError(403, 'Not the event owner', 'NOT_OWNER');
  }
  for (const field of EVENT_UPDATE_ALLOWLIST) {
    if (Object.prototype.hasOwnProperty.call(updateData, field)) {
      event[field] = updateData[field];
    }
  }
  await event.save();
  return event;
};

const deleteEvent = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }
  if (event.createdBy.toString() !== userId) {
    throw new ApiError(403, 'Not the event owner', 'NOT_OWNER');
  }
  await event.deleteOne();
  return { id: eventId };
};

const getStats = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }
  if (event.createdBy.toString() !== userId) {
    throw new ApiError(403, 'Not the event owner', 'NOT_OWNER');
  }

  const registrations = await Registration.find({ event: eventId });
  const registered = registrations.filter((r) => r.status === 'registered').length;
  const checkedIn = registrations.filter((r) => r.status === 'checked_in').length;
  const cancelled = registrations.filter((r) => r.status === 'cancelled').length;

  return {
    registered,
    checkedIn,
    cancelled,
    capacity: event.capacity,
    seatsLeft: event.capacity - event.seatsTaken,
    attendancePercentage:
      event.capacity > 0 ? Math.round((checkedIn / event.capacity) * 100) : 0,
    total: registrations.length,
  };
};

const getParticipants = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }
  if (event.createdBy.toString() !== userId) {
    throw new ApiError(403, 'Not the event owner', 'NOT_OWNER');
  }

  const participants = await Registration.find({ event: eventId })
    .populate('user', 'name email')
    .populate('team', 'name')
    .sort({ createdAt: -1 });

  return participants.map((p) => ({
    id: p._id,
    name: p.user ? p.user.name : 'Unknown',
    email: p.user ? p.user.email : '',
    ticketCode: p.ticketCode,
    status: p.status,
    checkedInAt: p.checkedInAt,
    checkedInBy: p.checkedInBy,
    team: p.team ? p.team.name : null,
  }));
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getStats,
  getParticipants,
};