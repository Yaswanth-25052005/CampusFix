import jwt from 'jsonwebtoken';
import AppError from './AppError.js';

/**
 * Returns JWT_SECRET from environment variables or fails loudly if unconfigured.
 */
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new AppError('Server authentication is not configured (missing JWT_SECRET).', 500);
  }
  return secret;
};

/**
 * Signs a JWT containing the authenticated user's ID and role.
 */
export const signToken = (user) => {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '7d';

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    secret,
    { algorithm: 'HS256', expiresIn }
  );
};

/**
 * Verifies a JWT and returns its decoded payload.
 */
export const verifyToken = (token) => {
  const secret = getJwtSecret();
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
};
