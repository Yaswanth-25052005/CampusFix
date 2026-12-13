import mongoose from 'mongoose';
import AppError from './AppError.js';

export const ensureValidObjectId = (id, label = 'issue ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
};

export const ensurePlainBody = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a valid JSON object.', 400);
  }
};

export const validateStringFields = (body, fields) => {
  for (const field of fields) {
    if (
      Object.hasOwn(body, field) &&
      body[field] !== undefined &&
      typeof body[field] !== 'string'
    ) {
      throw new AppError(`${field} must be a string.`, 400);
    }
  }
};
