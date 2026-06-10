// src/lib/auth/jwt.ts
import jwt from 'jsonwebtoken';

const ACCESS_SECRET = process.env.JWT_SECRET || 'fallback';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback_refresh';

export const signAccessToken = (payload: any) => {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: '15m' });
};

export const signRefreshToken = (payload: any) => {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
};

export const verifyToken = (token: string, isRefresh = false) => {
  try {
    return jwt.verify(token, isRefresh ? REFRESH_SECRET : ACCESS_SECRET);
  } catch (e) {
    return null;
  }
};