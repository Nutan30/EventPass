const registrationService = require('../services/registration.service');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const { registration, event } = await registrationService.registerIndividual(
    req.user.id,
    req.params.id
  );
  res.status(201).json({
    success: true,
    data: {
      registration: {
        id: registration._id,
        ticketCode: registration.ticketCode,
        status: registration.status,
        event: event._id,
      },
    },
  });
});

const cancel = asyncHandler(async (req, res) => {
  const { registration } = await registrationService.cancelRegistration(
    req.user.id,
    req.params.id
  );
  res.json({
    success: true,
    data: {
      registration: {
        id: registration._id,
        status: registration.status,
        cancelledAt: registration.cancelledAt,
      },
    },
  });
});

const me = asyncHandler(async (req, res) => {
  const registrations = await registrationService.getMyRegistrations(req.user.id);
  res.json({ success: true, data: { registrations } });
});

module.exports = { register, cancel, me };