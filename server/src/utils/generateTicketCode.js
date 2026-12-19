const crypto = require('crypto');

const generateTicketCode = () => crypto.randomBytes(8).toString('hex');

module.exports = generateTicketCode;