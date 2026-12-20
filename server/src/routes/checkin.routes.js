const express = require('express');
const { checkIn } = require('../controllers/checkin.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { validate } = require('../middleware/validate');
const { checkinSchema } = require('../validators/checkin.schema');

const router = express.Router();

router.post('/', auth, requireRole('organizer'), validate(checkinSchema), checkIn);

module.exports = router;