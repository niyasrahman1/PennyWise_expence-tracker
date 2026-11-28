function isTrustedOrigin(origin) {
  if (!origin) {
    return false;
  }

  const configuredOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  if (origin === configuredOrigin) {
    return true;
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
