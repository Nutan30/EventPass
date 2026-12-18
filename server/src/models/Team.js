const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    leader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, joinedAt: { type: Date, default: Date.now } }],
    inviteCode: { type: String, required: true, unique: true },
    status: { type: String, enum: ['draft', 'registered', 'cancelled'], default: 'draft' },
  },
  { timestamps: true }
);

teamSchema.index({ event: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Team', teamSchema);