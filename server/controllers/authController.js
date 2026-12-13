import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';
import { ensurePlainBody } from '../utils/validators.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * POST /api/auth/register
 * Registers a new student account and returns a signed JWT with safe user details.
 */
export const register = async (req, res, next) => {
  try {
    ensurePlainBody(req.body);
    const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const rawEmail =
      typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawName || !rawEmail || !rawPassword) {
      return next(new AppError('Name, email, and password are required.', 400));
    }

    if (!EMAIL_REGEX.test(rawEmail)) {
      return next(new AppError('Please provide a valid email address.', 400));
    }

    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return next(new AppError('Password must be between 6 and 128 characters long.', 400));
    }

    const existingUser = await User.findOne({ email: rawEmail });
    if (existingUser) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    // Public registration is strictly restricted to the student role.
    const user = await User.create({
      name: rawName,
      email: rawEmail,
      password: rawPassword,
      role: 'student',
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticates an existing user and returns a signed JWT with safe user details.
 */
export const login = async (req, res, next) => {
  try {
    ensurePlainBody(req.body);
    const rawEmail =
      typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawEmail || !rawPassword) {
      return next(new AppError('Email and password are required.', 400));
    }

    if (rawPassword.length > 128) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const user = await User.findOne({ email: rawEmail }).select('+password');
    if (!user || !(await user.matchPassword(rawPassword))) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's safe profile.
 */
export const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUser(req.user),
  });
};
