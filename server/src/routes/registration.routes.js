const express = require('express');
const router = express.Router();
const { register, cancel } = require('../controllers/registration.controller');
const { registerSchema } = require('../validators/registration.schema');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');

router.post('/:id/register', auth, validate(registerSchema), register);
router.delete('/:id/register', auth, cancel);

module.exports = router;