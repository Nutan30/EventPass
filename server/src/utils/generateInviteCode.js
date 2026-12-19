const crypto = require('crypto');

const generateInviteCode = () => crypto.randomBytes(8).toString('hex');

module.exports = generateInviteCode;