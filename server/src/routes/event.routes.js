const express = require('express');
const router = express.Router();
const { createEvent, getEvents, getEventById, updateEvent, deleteEvent } = require('../controllers/event.controller');
const { eventCreateSchema, eventUpdateSchema } = require('../validators/event.schema');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

router.get('/', getEvents);
router.get('/:id', getEventById);
router.post('/', auth, requireRole('organizer'), validate(eventCreateSchema), createEvent);
router.put('/:id', auth, validate(eventUpdateSchema), updateEvent);
router.delete('/:id', auth, deleteEvent);

module.exports = router;