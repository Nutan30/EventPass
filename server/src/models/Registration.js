const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    ticketCode: { type: String, required: true, unique: true },
    status: { type: String, enum: ['pending_payment', 'registered', 'checked_in', 'cancelled', 'expired'], default: 'registered' },
    checkedInAt: { type: Date },
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    holdExpiresAt: { type: Date },
  },
  { timestamps: true }
);

registrationSchema.index(
  { event: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending_payment', 'registered', 'checked_in'] },
    },
  }
);

module.exports = mongoose.model('Registration', registrationSchema);