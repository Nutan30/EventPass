const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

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
  Object.assign(event, updateData);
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

module.exports = { createEvent, getEvents, getEventById, updateEvent, deleteEvent };