const express = require('express');
const router = express.Router();
const { createEvent, getEvents, getEventById, updateEvent, deleteEvent, getStats, getParticipants } = require('../controllers/event.controller');
const { eventCreateSchema, eventUpdateSchema } = require('../validators/event.schema');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

router.get('/', getEvents);
router.get('/:id', getEventById);
router.post('/', auth, requireRole('organizer'), validate(eventCreateSchema), createEvent);
router.put('/:id', auth, requireRole('organizer'), validate(eventUpdateSchema), updateEvent);
router.get('/:id/stats', auth, requireRole('organizer'), getStats);
router.get('/:id/participants', auth, requireRole('organizer'), getParticipants);
router.delete('/:id', auth, requireRole('organizer'), deleteEvent);

module.exports = router;