const mongoose = require('mongoose');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');

/**
 * Protects private routes by validating the Bearer JWT access token
 * and attaching the verified user's safe profile and ID to req.user.
 */
async function protect(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Authentication required. Please log in.'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new ApiError(401, 'Authentication token is missing.'));
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Your session token has expired. Please refresh or log in again.'));
    }
    return next(new ApiError(401, 'Invalid authentication token.'));
  }

  if (!mongoose.Types.ObjectId.isValid(decoded.sub)) {
    return next(new ApiError(401, 'Invalid token subject.'));
  }

  try {
    const user = await User.findById(decoded.sub).select('-password');
    if (!user) {
      return next(new ApiError(401, 'User account no longer exists. Please log in again.'));
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { protect };
