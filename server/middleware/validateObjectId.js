const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

/**
 * Validates that the :id route parameter is a well-formed MongoDB ObjectId.
 */
function validateObjectId(req, _res, next) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, `Invalid task ID format: "${id}"`));
  }
  next();
}

module.exports = validateObjectId;
