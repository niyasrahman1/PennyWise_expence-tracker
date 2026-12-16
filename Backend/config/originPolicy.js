function isTrustedOrigin(origin) {
  if (!origin) {
    return false;
  }

  try {
    const requestOrigin = new URL(origin).origin;
    const configuredOrigin = new URL(process.env.CLIENT_ORIGIN || 'http://localhost:5173').origin;
    if (requestOrigin === configuredOrigin) {
      return true;
    }
  } catch {
    return false;
  }

  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  try {
    const url = new URL(origin);
    return url.protocol === 'http:'
      && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

function corsOrigin(origin, callback) {
  callback(null, isTrustedOrigin(origin) ? origin : false);
}

module.exports = { corsOrigin, isTrustedOrigin };
