import mongoose from 'mongoose';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { verifyToken } from '../utils/jwt.js';

/**
 * Verifies Bearer JWT in the Authorization header and attaches the user to req.user.
 */
export const protect = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const match = typeof authHeader === 'string' ? authHeader.match(/^Bearer\s+(.+)$/i) : null;

    if (!match) {
      return next(new AppError('Not authorized, no token provided.', 401));
    }

    const token = match[1].trim();
    if (!token) {
      return next(new AppError('Not authorized, no token provided.', 401));
    }

    const decoded = verifyToken(token);
    if (!decoded?.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
      return next(new AppError('Not authorized, invalid token.', 401));
    }

    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new AppError('Not authorized, user no longer exists.', 401));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};
