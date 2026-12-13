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

export const validateIssueForm = ({ title = '', description = '', category = '', priority = '' }) => {
  const errors = {};
  const trimmedTitle = title.trim();
  const trimmedDescription = description.trim();

  if (!trimmedTitle) {
    errors.title = 'Title is required.';
  } else if (trimmedTitle.length < 5) {
    errors.title = 'Title must be at least 5 characters long.';
  } else if (trimmedTitle.length > 100) {
    errors.title = 'Title cannot exceed 100 characters.';
  }

  if (!trimmedDescription) {
    errors.description = 'Description is required.';
  } else if (trimmedDescription.length < 10) {
    errors.description = 'Description must be at least 10 characters long.';
  } else if (trimmedDescription.length > 2000) {
    errors.description = 'Description cannot exceed 2000 characters.';
  }

  if (!category || !ISSUE_CATEGORIES.includes(category)) {
    errors.category = 'Please select a valid category.';
  }

  if (!priority || !ISSUE_PRIORITIES.includes(priority)) {
    errors.priority = 'Please select a valid priority.';
  }

  return errors;
};

export const formatDate = (isoString, { includeTime = false } = {}) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(includeTime && {
      hour: 'numeric',
      minute: '2-digit',
    }),
  }).format(date);
};
