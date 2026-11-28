const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { getTokenConfig } = require('../config/env');
const { generateAccessToken, generateRefreshToken, tokenAudience, tokenIssuer } = require('../utils/generateToken');

const REFRESH_COOKIE = 'pennywise_refresh';
const REFRESH_COOKIE_PATH = '/api/auth';
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function publicUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email };
}

function cookieOptions() {
  const { NODE_ENV } = getTokenConfig();
  return {
    httpOnly: true,
    secure: NODE_ENV === 'production',
    sameSite: NODE_ENV === 'production' ? 'none' : 'lax',
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_COOKIE_MAX_AGE,
  };
}

async function issueSession(user, res) {
  const tokenId = crypto.randomUUID();
  const refreshToken = generateRefreshToken(user._id.toString(), tokenId);
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 12);
  await user.save();
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  return {
    accessToken: generateAccessToken(user._id.toString()),
    user: publicUser(user),
  };
}

async function register(req, res) {
  const user = new User({
    name: req.body.name,
    email: req.body.email,
  });
  await user.setPassword(req.body.password);
  await user.save();
  const session = await issueSession(user, res);
  res.status(201).json(session);
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }
  res.json(await issueSession(user, res));
}

async function refresh(req, res) {
  const token = req.cookies.pennywise_refresh;
  if (!token) {
    return res.status(401).json({ message: 'Please sign in again' });
  }

  let claims;
  try {
    const { JWT_REFRESH_SECRET } = getTokenConfig();
    claims = jwt.verify(token, JWT_REFRESH_SECRET, {
      issuer: tokenIssuer,
      audience: tokenAudience,
    });
  } catch (error) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    }
    throw error;
  }

  if (claims.type !== 'refresh' || typeof claims.sub !== 'string') {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
  const user = await User.findById(claims.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || !(await bcrypt.compare(token, user.refreshTokenHash))) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    return res.status(401).json({ message: 'Your session is no longer valid. Please sign in again.' });
  }

  res.json(await issueSession(user, res));
}

async function logout(req, res) {
  const token = req.cookies.pennywise_refresh;
  if (token) {
    try {
      const { JWT_REFRESH_SECRET } = getTokenConfig();
      const claims = jwt.verify(token, JWT_REFRESH_SECRET, {
        issuer: tokenIssuer,
        audience: tokenAudience,
      });
      if (claims.type === 'refresh' && typeof claims.sub === 'string') {
        const user = await User.findById(claims.sub).select('+refreshTokenHash');
        if (user?.refreshTokenHash && await bcrypt.compare(token, user.refreshTokenHash)) {
          user.refreshTokenHash = undefined;
          await user.save();
        }
      }
    } catch (error) {
      if (error.name !== 'TokenExpiredError' && error.name !== 'JsonWebTokenError') {
        throw error;
      }
    }
  }
  res.clearCookie(REFRESH_COOKIE, cookieOptions()).status(204).end();
}

async function getMe(req, res) {
  res.json({ user: publicUser(req.user) });
}

module.exports = { getMe, login, logout, refresh, register };