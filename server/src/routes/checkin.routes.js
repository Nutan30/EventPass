const express = require('express');
const { checkIn } = require('../controllers/checkin.controller');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.post('/', auth, requireRole('organizer'), checkIn);

module.exports = router;