import Issue from '../models/Issue.js';
import IssueComment from '../models/IssueComment.js';
import AppError from '../utils/AppError.js';
import {
  ensurePlainBody,
  ensureValidObjectId,
  validateStringFields,
} from '../utils/validators.js';

const AUTHOR_FIELDS = 'name role';

const findAccessibleIssue = async (issueId, user, { adminAccess }) => {
  ensureValidObjectId(issueId);

  const issue = adminAccess
    ? await Issue.findById(issueId)
    : await Issue.findOne({ _id: issueId, reportedBy: user._id });

  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  return issue;
};

const listComments = async (req, res, next, { adminAccess }) => {
  try {
    const issue = await findAccessibleIssue(req.params.id, req.user, { adminAccess });

    const comments = await IssueComment.find({ issue: issue._id })
      .populate('author', AUTHOR_FIELDS)
      .sort({ createdAt: 1, _id: 1 });

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    return next(error);
  }
};

const createComment = async (req, res, next, { adminAccess }) => {
  try {
    const issue = await findAccessibleIssue(req.params.id, req.user, { adminAccess });
    ensurePlainBody(req.body);
    validateStringFields(req.body, ['message']);

    if (Object.hasOwn(req.body, 'status')) {
      return next(new AppError('Comments cannot modify issue status.', 400));
    }

    const rawMessage = typeof req.body.message === 'string' ? req.body.message.trim() : '';

    if (!rawMessage) {
      return next(new AppError('Comment message cannot be empty.', 400));
    }

    if (rawMessage.length > 1000) {
      return next(new AppError('Comment message cannot exceed 1000 characters.', 400));
    }

    const comment = await IssueComment.create({
      issue: issue._id,
      author: req.user._id,
      message: rawMessage,
    });

    await comment.populate('author', AUTHOR_FIELDS);

    return res.status(201).json({
      success: true,
      comment,
    });
  } catch (error) {
    return next(error);
  }
};

export const getStudentIssueComments = (req, res, next) =>
  listComments(req, res, next, { adminAccess: false });

export const addStudentIssueComment = (req, res, next) =>
  createComment(req, res, next, { adminAccess: false });

export const getAdminIssueComments = (req, res, next) =>
  listComments(req, res, next, { adminAccess: true });

export const addAdminIssueComment = (req, res, next) =>
  createComment(req, res, next, { adminAccess: true });
