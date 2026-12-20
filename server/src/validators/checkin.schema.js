const { z } = require('zod');

const checkinSchema = z.object({
  ticketCode: z.string().trim().min(1, 'Ticket code is required').max(128, 'Invalid ticket code'),
});

module.exports = { checkinSchema };
