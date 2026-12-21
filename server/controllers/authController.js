const mongoose = require('mongoose');
const { User } = require('../models/User');
const { Task } = require('../models/Task');
const { RefreshSession } = require('../models/RefreshSession');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseCookies } = require('../utils/cookies');
const {
  REFRESH_COOKIE_NAME,
  createRefreshTokenId,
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
  const sessionId = new mongoose.Types.ObjectId();
  const tokenId = createRefreshTokenId();
  const refreshToken = signRefreshToken(user._id, sessionId, tokenId);
  const refreshClaims = verifyRefreshToken(refreshToken);

  await RefreshSession.create({
    _id: sessionId,
    user: user._id,
    currentTokenId: tokenId,
    expiresAt: new Date(refreshClaims.exp * 1000),
  });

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

  if (!mongoose.Types.ObjectId.isValid(decoded.sub)) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    throw new ApiError(401, 'Invalid session token. Please log in again.');
  }

  const user = await User.findById(decoded.sub).select('-password');
  if (!user) {
    await RefreshSession.updateOne(
      { _id: decoded.sid, user: decoded.sub, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    throw new ApiError(401, 'User account no longer exists.');
  }

  const session = await RefreshSession.findOne({
    _id: decoded.sid,
    user: decoded.sub,
  });
  const now = new Date();
  if (!session || session.revokedAt || session.expiresAt <= now) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    throw new ApiError(401, 'Session is no longer active. Please log in again.');
  }

  if (session.currentTokenId !== decoded.jti) {
    await RefreshSession.updateOne(
      { _id: session._id, user: decoded.sub, revokedAt: null },
      { $set: { revokedAt: now } }
    );
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    throw new ApiError(401, 'Refresh token reuse detected. Please log in again.');
  }

  const nextTokenId = createRefreshTokenId();
  const newRefreshToken = signRefreshToken(user._id, session._id, nextTokenId);
  const newRefreshClaims = verifyRefreshToken(newRefreshToken);
  const rotatedSession = await RefreshSession.findOneAndUpdate(
    {
      _id: session._id,
      user: user._id,
      currentTokenId: decoded.jti,
      expiresAt: { $gt: now },
      revokedAt: null,
    },
    {
      $set: {
        currentTokenId: nextTokenId,
        expiresAt: new Date(newRefreshClaims.exp * 1000),
      },
    },
    { new: true }
  );

  if (!rotatedSession) {
    await RefreshSession.updateOne(
      { _id: session._id, user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    res.clearCookie(REFRESH_COOKIE_NAME, {
      ...getRefreshCookieOptions(),
      maxAge: undefined,
    });
    throw new ApiError(401, 'Refresh token reuse detected. Please log in again.');
  }

  const newAccessToken = signAccessToken(user._id);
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
const logout = asyncHandler(async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const refreshToken = cookies[REFRESH_COOKIE_NAME];
  if (refreshToken) {
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken, { ignoreExpiration: true });
    } catch {
      decoded = null;
    }

    if (decoded) {
      await RefreshSession.updateOne(
        { _id: decoded.sid, user: decoded.sub, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  }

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
