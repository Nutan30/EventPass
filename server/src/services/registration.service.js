const Registration = require('../models/Registration');
const Event = require('../models/Event');
const User = require('../models/User');
const generateTicketCode = require('../utils/generateTicketCode');
const ApiError = require('../utils/ApiError');

const registerIndividual = async (userId, eventId) => {
  // 1. Validate user, event, and deadline
  const [user, event] = await Promise.all([
    User.findById(userId),
    Event.findById(eventId),
  ]);

  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }
  if (!event) {
    throw new ApiError(404, 'Event not found', 'EVENT_NOT_FOUND');
  }

  const now = new Date();
  if (new Date(event.registrationDeadline) <= now) {
    throw new ApiError(409, 'Registration deadline has passed', 'REGISTRATION_CLOSED');
  }

  // 2. Insert Registration first — partial unique index blocks duplicates
  //    without touching seatsTaken
  const ticketCode = generateTicketCode();
  let registration;
  try {
    registration = await Registration.create({
      event: eventId,
      user: userId,
      ticketCode,
      status: 'registered',
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.event && err.keyPattern?.user) {
      throw new ApiError(409, 'You are already registered for this event', 'ALREADY_REGISTERED');
    }
    throw err;
  }

  // 3. Conditional atomic seat claim
  let updatedEvent;
  try {
    updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        registrationDeadline: { $gt: now },
        $expr: { $lt: ['$seatsTaken', '$capacity'] },
      },
      { $inc: { seatsTaken: 1 } },
      { new: true }
    );
  } catch (err) {
    // DB error — clean up the just-created registration before rethrowing
    await Registration.deleteOne({ _id: registration._id });
    throw err;
  }

  // 4. Compensating delete if no seat claimed — distinguish deadline vs full
  if (!updatedEvent) {
    const freshEvent = await Event.findById(eventId);
    if (freshEvent && new Date(freshEvent.registrationDeadline) <= now) {
      await Registration.deleteOne({ _id: registration._id });
      throw new ApiError(409, 'Registration deadline has passed', 'REGISTRATION_CLOSED');
    }
    await Registration.deleteOne({ _id: registration._id });
    throw new ApiError(409, 'Event is full', 'EVENT_FULL');
  }

  return { registration, event: updatedEvent };
};

const getMyRegistrations = async (userId) => {
  const registrations = await Registration.find({ user: userId })
    .populate('event', 'title venue startsAt registrationDeadline participationType fee')
    .sort({ createdAt: -1 });
  return registrations;
};

const cancelRegistration = async (userId, eventId) => {
  const now = new Date();

  // Enforce deadline before attempting cancellation
  const event = await Event.findById(eventId);
  if (event && new Date(event.registrationDeadline) <= now) {
    throw new ApiError(409, 'Cancellation deadline has passed', 'CANCELLATION_CLOSED');
  }

  // Atomically transition registered -> cancelled first
  const registration = await Registration.findOneAndUpdate(
    { event: eventId, user: userId, status: 'registered' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true }
  );

  if (!registration) {
    // Determine why cancellation failed — use partial index where possible
    const existing = await Registration.findOne({
      event: eventId,
      user: userId,
      status: { $in: ['pending_payment', 'checked_in'] },
    });
    if (existing) {
      throw new ApiError(409, `Cannot cancel a ${existing.status} registration`, 'CANNOT_CANCEL');
    }
    // Fallback for cancelled/expired (not covered by partial index) — rare edge case
    const anyExisting = await Registration.findOne({ event: eventId, user: userId });
    if (!anyExisting) {
      throw new ApiError(404, 'Registration not found', 'REGISTRATION_NOT_FOUND');
    }
    throw new ApiError(409, `Cannot cancel a ${anyExisting.status} registration`, 'CANNOT_CANCEL');
  }

  try {
    const updatedEvent = await Event.findOneAndUpdate(
      { _id: eventId, seatsTaken: { $gt: 0 } },
      { $inc: { seatsTaken: -1 } }
    );
    if (!updatedEvent) {
      throw new Error('Could not release the reserved event seat');
    }
  } catch (decrementError) {
    try {
      const restoredRegistration = await Registration.findOneAndUpdate(
        { _id: registration._id, status: 'cancelled' },
        { $set: { status: 'registered', cancelledAt: null } },
        { new: true }
      );
      if (!restoredRegistration) {
        throw new Error('Could not restore the registration after seat release failed');
      }
    } catch (rollbackError) {
      console.error('[CRITICAL] Failed to restore registration after seat decrement failure', rollbackError);
      rollbackError.cause = decrementError;
      throw rollbackError;
    }
    throw decrementError;
  }

  return { registration };
};

module.exports = { registerIndividual, cancelRegistration, getMyRegistrations };