const { z } = require('zod');

const eventBaseSchema = z.object({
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

const eventCreateSchema = eventBaseSchema.superRefine((data, ctx) => {
  if (new Date(data.registrationDeadline) >= new Date(data.startsAt)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['registrationDeadline'],
      message: 'Registration deadline must be before the event start time',
    });
  }
  if (data.participationType === 'team') {
    if (data.minTeamSize == null || data.maxTeamSize == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minTeamSize'],
        message: 'Team size limits are required for team events',
      });
    } else if (data.minTeamSize > data.maxTeamSize) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxTeamSize'],
        message: 'Max team size must be greater than or equal to min team size',
      });
    }
  }
});

const eventUpdateSchema = eventBaseSchema.partial().superRefine((data, ctx) => {
  if (
    data.startsAt != null &&
    data.registrationDeadline != null &&
    new Date(data.registrationDeadline) >= new Date(data.startsAt)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['registrationDeadline'],
      message: 'Registration deadline must be before the event start time',
    });
  }
  if (
    data.minTeamSize != null &&
    data.maxTeamSize != null &&
    data.minTeamSize > data.maxTeamSize
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['maxTeamSize'],
      message: 'Max team size must be greater than or equal to min team size',
    });
  }
});

module.exports = { eventCreateSchema, eventUpdateSchema };