const teamService = require('../services/team.service');
const asyncHandler = require('../utils/asyncHandler');

const createTeam = asyncHandler(async (req, res) => {
  const team = await teamService.createTeam(req.user.id, req.params.id, req.body && req.body.name);
  res.status(201).json({ success: true, data: { team } });
});

const joinTeam = asyncHandler(async (req, res) => {
  const team = await teamService.joinTeam(req.user.id, req.body && req.body.inviteCode);
  res.json({ success: true, data: { team } });
});

const leaveTeam = asyncHandler(async (req, res) => {
  const result = await teamService.leaveTeam(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});

const submitTeam = asyncHandler(async (req, res) => {
  const result = await teamService.submitTeam(req.user.id, req.params.id);
  res.json({ success: true, data: result });
});

const getMyTeam = asyncHandler(async (req, res) => {
  const team = await teamService.getMyTeam(req.user.id, req.params.id);
  res.json({ success: true, data: { team } });
});

module.exports = { createTeam, joinTeam, leaveTeam, submitTeam, getMyTeam };
