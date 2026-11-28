const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { getTokenConfig } = require('../config/env');

async function protect(req, res, next) {
  const authorization = req.get('authorization');
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  let claims;
  try {
    const { JWT_ACCESS_SECRET } = getTokenConfig();
    claims = jwt.verify(authorization.slice(7), JWT_ACCESS_SECRET, {
      issuer: 'pennywise-api',
      audience: 'pennywise-client',
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    }
    return next(error);
  }

  if (typeof claims.sub !== 'string') {
    return res.status(401).json({ message: 'Invalid authentication token' });
  }

  const user = await User.findById(claims.sub).select('_id name email');
  if (!user) {
    return res.status(401).json({ message: 'Account no longer exists' });
  }
  req.user = user;
  next();
}

module.exports = { protect };