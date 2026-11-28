function notFoundHandler(error, req, res, next) {
  next(error);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let status = error.statusCode || error.status || 500;
  let message = error.message || 'An unexpected error occurred';

  if (error.code === 11000) {
    status = 409;
    message = 'An account with that email already exists';
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    status = 400;
    message = 'The request contains invalid data';
  } else if (status >= 500) {
    if (!error.expose) message = 'An unexpected error occurred';
    console.error(error);
  }

  const response = { message };
  if (error.details) {
    response.details = error.details;
  }
  res.status(status).json(response);
}

module.exports = { errorHandler, notFoundHandler };
