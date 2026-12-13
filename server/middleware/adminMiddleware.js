import AppError from '../utils/AppError.js';

/**
 * Restricts route access to authenticated users with the 'admin' role.
 * Must be used after the `protect` middleware.
 */
export const requireAdmin = (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Not authorized, authentication required.', 401));
  }

  if (req.user.role !== 'admin') {
    return next(new AppError('Forbidden: admin access required.', 403));
  }

  return next();
};
