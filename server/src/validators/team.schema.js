const { z } = require('zod');

const createTeamSchema = z.object({
  name: z.string().min(2, 'Team name must be at least 2 characters').max(60, 'Team name too long'),
});

const joinTeamSchema = z.object({
  inviteCode: z.string().min(1, 'Invite code is required'),
});

module.exports = { createTeamSchema, joinTeamSchema };