const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    venue: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    registrationDeadline: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1 },
    seatsTaken: { type: Number, default: 0, min: 0 },
    participationType: { type: String, enum: ['individual', 'team'], default: 'individual' },
    minTeamSize: { type: Number, min: 1 },
    maxTeamSize: { type: Number, min: 1 },
    fee: { type: Number, default: 0, min: 0 },
    feeType: { type: String, enum: ['per_person', 'per_team'], default: 'per_person' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

eventSchema.index({ startsAt: 1 });
eventSchema.index({ createdBy: 1 });
eventSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Event', eventSchema);