const express = require('express');
const { register, cancel, me } = require('../controllers/registration.controller');
const { registerSchema } = require('../validators/registration.schema');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');

const eventRegistrationRouter = express.Router();
eventRegistrationRouter.post('/:id/register', auth, validate(registerSchema), register);
eventRegistrationRouter.delete('/:id/register', auth, cancel);

const myRegistrationRouter = express.Router();
myRegistrationRouter.get('/me', auth, me);

module.exports = { eventRegistrationRouter, myRegistrationRouter };