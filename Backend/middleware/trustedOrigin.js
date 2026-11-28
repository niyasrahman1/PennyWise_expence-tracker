const { isTrustedOrigin } = require('../config/originPolicy');

function requireTrustedOrigin(req, res, next) {
  if (!isTrustedOrigin(req.get('origin'))) {
    return res.status(403).json({ message: 'Request origin is not allowed' });
  }
  next();
}

module.exports = requireTrustedOrigin;
