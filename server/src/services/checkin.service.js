const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');

const checkIn = async (organizerId, ticketCode) => {
  // Find registration by ticketCode and populate event to verify ownership
  const registration = await Registration.findOne({
    ticketCode,
  }).populate('event').populate('user', 'name email');

  if (!registration) {
    throw new ApiError(404, 'Invalid ticket code', 'INVALID_TICKET');
  }

  // Verify the organizer owns this ticket's event
  if (registration.event.createdBy.toString() !== organizerId) {
    throw new ApiError(403, 'Not your event', 'NOT_YOUR_EVENT');
  }

  // Atomically update only where status is 'registered'
  const result = await Registration.findOneAndUpdate(
    { _id: registration._id, status: 'registered' },
    {
      status: 'checked_in',
      checkedInAt: new Date(),
      checkedInBy: organizerId,
    },
    { new: true }
  );

  if (!result) {
    // Registration exists but status is no longer 'registered' — determine why
    const current = await Registration.findOne({ ticketCode });
    if (!current) {
      throw new ApiError(404, 'Invalid ticket code', 'INVALID_TICKET');
    }
    if (current.status === 'checked_in') {
      throw new ApiError(409, 'Ticket already used', 'ALREADY_USED');
    }
    if (current.status === 'cancelled') {
      throw new ApiError(409, 'Ticket is cancelled', 'CANCELLED');
    }
    if (current.status === 'expired') {
      throw new ApiError(409, 'Ticket has expired', 'EXPIRED');
    }
    if (current.status === 'pending_payment') {
      throw new ApiError(409, 'Ticket is pending payment', 'PENDING_PAYMENT');
    }
    throw new ApiError(409, 'Ticket cannot be checked in', 'INVALID_TICKET_STATE');
  }

  await result.populate('user', 'name email');
  return result;
};

module.exports = { checkIn };