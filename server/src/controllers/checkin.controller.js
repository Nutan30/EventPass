const checkinService = require('../services/checkin.service');
const asyncHandler = require('../utils/asyncHandler');

const checkIn = asyncHandler(async (req, res) => {
  const result = await checkinService.checkIn(req.user.id, req.body.ticketCode);
  res.json({
    success: true,
    data: {
      attendee: result.user ? result.user.name : 'Unknown',
      checkInAt: result.checkedInAt,
      ticketCode: result.ticketCode,
    },
  });
});

module.exports = { checkIn };