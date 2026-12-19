const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const checkIn = asyncHandler(async (organizerId, ticketCode) => {
  const result = await Registration.findOneAndUpdate(
    { ticketCode, status: 'registered' },
    {
      status: 'checked_in',
      checkedInAt: new Date(),
      checkedInBy: organizerId,
    },
    { new: true, strict: { fields: ['ticketCode', 'status'] } }
  );

  if (!result) {
    // Determine the reason for not finding a registrable ticket
    const existing = await Registration.findOne({ ticketCode });

    if (!existing) {
      throw new ApiError(404, 'Invalid ticket code', 'INVALID_TICKET');
    }

    if (existing.status === 'checked_in') {
      throw new ApiError(409, 'Ticket already used', 'ALREADY_USED');
    }

    if (existing.status === 'cancelled') {
      throw new ApiError(409, 'Ticket is cancelled', 'CANCELLED');
    }

    if (existing.status === 'expired') {
      throw new ApiError(409, 'Ticket has expired', 'EXPIRED');
    }

    throw new ApiError(400, 'Ticket is in an invalid state', 'INVALID_TICKET');
  }

  return result;
});

module.exports = { checkIn };