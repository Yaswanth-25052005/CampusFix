import Issue, {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../models/Issue.js';
import AppError from '../utils/AppError.js';
import {
  ensurePlainBody,
  ensureValidObjectId,
  validateStringFields,
} from '../utils/validators.js';

const REPORTER_FIELDS = 'name email role';
const ALLOWED_STATUS_UPDATE_FIELDS = new Set(['status', 'resolutionNotes']);
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const parsePositiveInt = (rawValue, fallback, fieldName, max = Number.MAX_SAFE_INTEGER) => {
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }

  if (typeof rawValue !== 'string' || !rawValue.trim()) {
    throw new AppError(`${fieldName} must be a positive integer.`, 400);
  }

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
    throw new AppError(
      max < Number.MAX_SAFE_INTEGER
        ? `${fieldName} must be an integer between 1 and ${max}.`
        : `${fieldName} must be a positive integer.`,
      400
    );
  }
  return parsed;
};

const validateFilterEnum = (value, allowedValues, fieldName) => {
  if (value === undefined || value === '') {
    return undefined;
  }
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    throw new AppError(`Invalid ${fieldName} filter.`, 400);
  }
  return value;
};

/**
 * GET /api/admin/issues
 * Lists all issues with optional status/category/priority filters and pagination.
 */
export const getAllIssues = async (req, res, next) => {
  try {
    const status = validateFilterEnum(req.query.status, ISSUE_STATUSES, 'status');
    const category = validateFilterEnum(req.query.category, ISSUE_CATEGORIES, 'category');
    const priority = validateFilterEnum(req.query.priority, ISSUE_PRIORITIES, 'priority');

    const page = parsePositiveInt(req.query.page, DEFAULT_PAGE, 'page');
    const limit = parsePositiveInt(req.query.limit, DEFAULT_LIMIT, 'limit', MAX_LIMIT);
    const skip = (page - 1) * limit;

    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    const [issues, total] = await Promise.all([
      Issue.find(filter)
        .populate('reportedBy', REPORTER_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      Issue.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: issues.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      issues,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/issues/:id
 * Retrieves any campus issue by ID.
 */
export const getAdminIssueById = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id);

    const issue = await Issue.findById(req.params.id).populate(
      'reportedBy',
      REPORTER_FIELDS
    );

    if (!issue) {
      return next(new AppError('Issue not found.', 404));
    }

    return res.status(200).json({
      success: true,
      issue,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/admin/issues/:id/status
 * Updates issue status and optional resolution notes.
 */
export const updateIssueStatus = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id);
    ensurePlainBody(req.body);

    if (Object.hasOwn(req.body, 'reportedBy')) {
      return next(new AppError('Issue reporter cannot be modified.', 403));
    }

    for (const key of Object.keys(req.body)) {
      if (!ALLOWED_STATUS_UPDATE_FIELDS.has(key)) {
        return next(
          new AppError(`Field '${key}' cannot be modified via the status endpoint.`, 400)
        );
      }
    }

    validateStringFields(req.body, ['status', 'resolutionNotes']);

    const { status, resolutionNotes } = req.body;

    if (!status || !ISSUE_STATUSES.includes(status)) {
      return next(
        new AppError(
          `Status is required and must be one of: ${ISSUE_STATUSES.join(', ')}.`,
          400
        )
      );
    }

    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return next(new AppError('Issue not found.', 404));
    }

    issue.status = status;
    if (resolutionNotes !== undefined) {
      issue.resolutionNotes = resolutionNotes;
    }

    await issue.save();
    await issue.populate('reportedBy', REPORTER_FIELDS);

    return res.status(200).json({
      success: true,
      issue,
    });
  } catch (error) {
    return next(error);
  }
};
