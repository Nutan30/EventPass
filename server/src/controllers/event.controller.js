const eventService = require('../services/event.service');
const asyncHandler = require('../utils/asyncHandler');

const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user.id);
  res.status(201).json({ success: true, data: { event } });
});

const getEvents = asyncHandler(async (req, res) => {
  const events = await eventService.getEvents(req.query);
  res.json({ success: true, data: { events } });
});

const getEventById = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.id);
  res.json({ success: true, data: { event } });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body, req.user.id);
  res.json({ success: true, data: { event } });
});

const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id, req.user.id);
  res.json({ success: true, data: { message: 'Event deleted' } });
});

module.exports = { createEvent, getEvents, getEventById, updateEvent, deleteEvent };