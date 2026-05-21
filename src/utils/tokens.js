const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const accessSecret = process.env.JWT_SECRET || 'secret123';
const refreshSecret = process.env.JWT_REFRESH_SECRET || 'refresh_secret123';

function createAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    accessSecret,
    { expiresIn: '1h' }
  );
}

function createRefreshToken(user) {
  return jwt.sign(
    {
      id: user.id
    },
    refreshSecret,
    { expiresIn: '7d' }
  );
}

function createRandomToken() {
  return crypto.randomBytes(32).toString('hex');
}

module.exports = {
  accessSecret,
  refreshSecret,
  createAccessToken,
  createRefreshToken,
  createRandomToken
};
