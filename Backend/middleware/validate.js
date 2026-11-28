const { AppError } = require('../utils/AppError');

function validate(schema, property = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[property]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(400, 'Please check the submitted information', details));
    }
    req[property] = result.data;
    next();
  };
}

module.exports = validate;
