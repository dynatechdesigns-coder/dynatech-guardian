import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/jwt.js';
import { env } from '../config/env.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required');

  const payload = verifyToken(token); // throws JsonWebTokenError -> handled in error middleware
  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'User no longer exists');

  // Judge sessions are revoked the moment the demo login is switched off.
  // Ordinary sessions are unaffected by that flag.
  if (user.judge && !env.demoLogin.enabled) {
    throw new ApiError(401, 'This judge session has been revoked. Please sign in again');
  }

  if (!Number.isSafeInteger(payload.sessionVersion) || payload.sessionVersion !== (user.sessionVersion ?? 0)) {
    throw new ApiError(401, 'Your session has expired. Please sign in again');
  }

  req.user = user;
  req.isJudge = user.judge === true;
  next();
});
