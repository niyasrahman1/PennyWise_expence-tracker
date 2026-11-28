class AppError extends Error {
  constructor(statusCode, message, details, options = {}) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.expose = statusCode < 500 || options.expose === true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { AppError };
