const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Evaluates express-validator rules and returns a structured 400 ApiError when invalid.
 */
function validateRequest(req, _res, next) {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const formattedErrors = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    const primaryMessage = formattedErrors[0]?.message || 'Validation failed';
    return next(new ApiError(400, primaryMessage, formattedErrors));
  }

  next();
}

module.exports = validateRequest;
