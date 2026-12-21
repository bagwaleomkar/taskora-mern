const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const REFRESH_COOKIE_NAME = 'taskora_refresh';
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getAccessSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET environment variable is not defined');
  }
  return secret;
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET environment variable is not defined');
  }
  return secret;
}

/**
 * Generates a short-lived signed JWT access token with user ID as subject (`sub`).
 */
function signAccessToken(userId) {
  return jwt.sign({ type: 'access' }, getAccessSecret(), {
    subject: String(userId),
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
}

/**
 * Generates a signed JWT refresh token stored in an HttpOnly cookie.
 */
function createRefreshTokenId() {
  return crypto.randomBytes(32).toString('hex');
}

function signRefreshToken(userId, sessionId, tokenId) {
  return jwt.sign({ type: 'refresh', sid: String(sessionId), jti: tokenId }, getRefreshSecret(), {
    subject: String(userId),
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
}

function verifyAccessToken(token) {
  const decoded = jwt.verify(token, getAccessSecret());
  if (decoded.type !== 'access' || !decoded.sub) {
    throw new Error('Invalid access token payload');
  }
  return decoded;
}

function verifyRefreshToken(token, options = {}) {
  const decoded = jwt.verify(token, getRefreshSecret(), {
    ignoreExpiration: options.ignoreExpiration === true,
  });
  if (
    decoded.type !== 'refresh' ||
    !/^[a-f\d]{24}$/i.test(decoded.sub || '') ||
    !/^[a-f\d]{24}$/i.test(decoded.sid || '') ||
    !/^[a-f\d]{64}$/i.test(decoded.jti || '') ||
    !Number.isFinite(decoded.exp)
  ) {
    throw new Error('Invalid refresh token payload');
  }
  return decoded;
}

/**
 * Secure cookie options for the HttpOnly refresh token cookie.
 */
function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  };
}

/**
 * Formats a user document into a safe public response object (never exposes password).
 */
function formatSafeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

module.exports = {
  REFRESH_COOKIE_NAME,
  createRefreshTokenId,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  getRefreshCookieOptions,
  formatSafeUser,
};
