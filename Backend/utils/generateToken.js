const jwt = require('jsonwebtoken');
const { getTokenConfig } = require('../config/env');

const tokenIssuer = 'pennywise-api';
const tokenAudience = 'pennywise-client';

function generateAccessToken(userId) {
  const config = getTokenConfig();
  return jwt.sign({ sub: userId }, config.JWT_ACCESS_SECRET, {
    expiresIn: config.JWT_ACCESS_TTL,
    issuer: tokenIssuer,
    audience: tokenAudience,
  });
}

function generateRefreshToken(userId, tokenId) {
  const config = getTokenConfig();
  return jwt.sign({ sub: userId, jti: tokenId, type: 'refresh' }, config.JWT_REFRESH_SECRET, {
    expiresIn: config.JWT_REFRESH_TTL,
    issuer: tokenIssuer,
    audience: tokenAudience,
  });
}

module.exports = { generateAccessToken, generateRefreshToken, tokenAudience, tokenIssuer };