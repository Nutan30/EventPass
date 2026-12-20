const express = require('express');
const {
  createTeam,
  joinTeam,
  leaveTeam,
  submitTeam,
  getMyTeam,
} = require('../controllers/team.controller');
const { createTeamSchema, joinTeamSchema } = require('../validators/team.schema');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/events/:id/teams', auth, validate(createTeamSchema), createTeam);
router.post('/teams/join', auth, validate(joinTeamSchema), joinTeam);
router.delete('/teams/:id/members/me', auth, leaveTeam);
router.post('/teams/:id/submit', auth, submitTeam);
router.get('/events/:id/teams/me', auth, getMyTeam);

module.exports = router;
