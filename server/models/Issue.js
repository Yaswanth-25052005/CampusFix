import mongoose from 'mongoose';

export const ISSUE_CATEGORIES = [
  'Wi-Fi / Internet',
  'Classroom',
  'Laboratory',
  'Electricity',
  'Water Supply',
  'Infrastructure',
  'Cleanliness',
  'Other',
];

export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High'];

export const ISSUE_STATUSES = ['Open', 'In Progress', 'Resolved', 'Rejected'];

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters long'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ISSUE_CATEGORIES,
        message: '{VALUE} is not a valid issue category',
      },
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: '{VALUE} is not a valid issue priority',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: '{VALUE} is not a valid issue status',
      },
      default: 'Open',
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Resolution notes cannot exceed 1000 characters'],
      default: '',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference is required'],
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Issue = mongoose.model('Issue', issueSchema);

export default Issue;
