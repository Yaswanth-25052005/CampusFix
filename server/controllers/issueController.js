import Issue from '../models/Issue.js';
import IssueComment from '../models/IssueComment.js';
import AppError from '../utils/AppError.js';
import {
  ensurePlainBody,
  ensureValidObjectId,
  validateStringFields,
} from '../utils/validators.js';

const EDITABLE_FIELDS = ['title', 'description', 'category', 'priority'];
const REPORTER_FIELDS = 'name email role';

/**
 * POST /api/issues
 * Creates a new campus issue attributed to the authenticated user.
 */
export const createIssue = async (req, res, next) => {
  try {
    ensurePlainBody(req.body);
    validateStringFields(req.body, ['title', 'description', 'category', 'priority']);

    const { title, description, category, priority } = req.body;

    const issueData = {
      title,
      description,
      category,
      reportedBy: req.user._id,
      status: 'Open',
    };

    if (priority !== undefined) {
      issueData.priority = priority;
    }

    const createdIssue = await Issue.create(issueData);
    await createdIssue.populate('reportedBy', REPORTER_FIELDS);

    return res.status(201).json({
      success: true,
      issue: createdIssue,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/issues
 * Lists issues created by the currently authenticated user.
 */
export const getMyIssues = async (req, res, next) => {
  try {
    const issues = await Issue.find({ reportedBy: req.user._id })
      .populate('reportedBy', REPORTER_FIELDS)
      .sort({ createdAt: -1, _id: -1 });

    return res.status(200).json({
      success: true,
      count: issues.length,
      issues,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/issues/:id
 * Fetches a single issue belonging to the authenticated user.
 */
export const getIssueById = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id);

    const issue = await Issue.findOne({
      _id: req.params.id,
      reportedBy: req.user._id,
    }).populate('reportedBy', REPORTER_FIELDS);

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
 * PATCH /api/issues/:id
 * Updates editable fields on the authenticated user's Open issue.
 */
export const updateMyIssue = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id);
    ensurePlainBody(req.body);

    const issue = await Issue.findOne({
      _id: req.params.id,
      reportedBy: req.user._id,
    });

    if (!issue) {
      return next(new AppError('Issue not found.', 404));
    }

    if (Object.hasOwn(req.body, 'status')) {
      return next(new AppError('Students are not allowed to modify issue status.', 403));
    }

    if (Object.hasOwn(req.body, 'reportedBy')) {
      return next(new AppError('Issue reporter cannot be modified.', 403));
    }

    if (issue.status !== 'Open') {
      return next(new AppError('Only Open issues can be edited.', 400));
    }

    const updatesToApply = EDITABLE_FIELDS.filter(
      (field) => Object.hasOwn(req.body, field) && req.body[field] !== undefined
    );

    if (updatesToApply.length === 0) {
      return next(
        new AppError(
          'Provide at least one editable field: title, description, category, or priority.',
          400
        )
      );
    }

    validateStringFields(req.body, updatesToApply);

    for (const field of updatesToApply) {
      issue[field] = req.body[field];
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

/**
 * DELETE /api/issues/:id
 * Deletes the authenticated user's issue only while it remains Open.
 */
export const deleteMyIssue = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id);

    const issue = await Issue.findOne({
      _id: req.params.id,
      reportedBy: req.user._id,
    });

    if (!issue) {
      return next(new AppError('Issue not found.', 404));
    }

    if (issue.status !== 'Open') {
      return next(new AppError('Only Open issues can be deleted.', 400));
    }

    await IssueComment.deleteMany({ issue: issue._id });
    await issue.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Issue deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
