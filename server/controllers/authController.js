const { User } = require('../models/User');
const { Task } = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseCookies } = require('../utils/cookies');
const {
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getRefreshCookieOptions,
  formatSafeUser,
} = require('../utils/jwt');

/**
 * @desc   Register a new user account
 * @route  POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const user = await User.create({
    name: req.body.name.trim(),
    email: normalizedEmail,
    password: req.body.password,
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully. Please log in to continue.',
    data: {
      user: formatSafeUser(user),
    },
  });
});

/**
 * @desc   Authenticate user and issue short-lived access token + HttpOnly refresh cookie
 * @route  POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.trim().toLowerCase();
  const { password } = req.body;

  // Explicitly select password solely for bcrypt verification
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      accessToken,
      user: formatSafeUser(user),
    },
  });
});

/**
 * @desc   Rotate/issue a fresh access token using the HttpOnly refresh cookie
 * @route  POST /api/auth/refresh
 */
const refresh = asyncHandler(async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const refreshToken = cookies[REFRESH_COOKIE_NAME];

  if (!refreshToken) {
    throw new ApiError(401, 'No active session found. Please log in.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your session has expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid session token. Please log in again.');
  }

  const user = await User.findById(decoded.sub).select('-password');
  if (!user) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    throw new ApiError(401, 'User account no longer exists.');
  }

  const newAccessToken = signAccessToken(user._id);
  const newRefreshToken = signRefreshToken(user._id);
  res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, getRefreshCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Session refreshed successfully.',
    data: {
      accessToken: newAccessToken,
      user: formatSafeUser(user),
    },
  });
});

/**
 * @desc   Get the currently authenticated user's safe profile
 * @route  GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  const taskCount = await Task.countDocuments({ owner: req.user.id });

  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully.',
    data: {
      user: req.user,
      taskCount,
    },
  });
});

/**
 * @desc   Log out user by clearing the HttpOnly refresh cookie
 * @route  POST /api/auth/logout
 */
const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getRefreshCookieOptions(),
    maxAge: undefined,
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
    data: {},
  });
});

module.exports = {
  register,
  login,
  refresh,
  getMe,
  logout,
};
