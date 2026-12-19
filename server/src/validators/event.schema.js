const { z } = require('zod');

const eventCreateSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(120, 'Title too long'),
  description: z.string().max(2000, 'Description too long'),
  venue: z.string().min(1, 'Venue is required'),
  startsAt: z.string().datetime('Invalid start date'),
  registrationDeadline: z.string().datetime('Invalid registration deadline'),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1'),
  participationType: z.enum(['individual', 'team']),
  minTeamSize: z.coerce.number().int().min(1).optional(),
  maxTeamSize: z.coerce.number().int().min(1).optional(),
  fee: z.coerce.number().int().min(0, 'Fee must be a non-negative integer'),
  feeType: z.enum(['per_person', 'per_team']).optional(),
});

const eventUpdateSchema = eventCreateSchema.partial();

module.exports = { eventCreateSchema, eventUpdateSchema };