import { useState } from 'react';
import FormField from './FormField.jsx';
import AlertBanner from './AlertBanner.jsx';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  validateIssueForm,
} from '../utils/issueConstants.js';

export default function IssueForm({
  initialValues = {
    title: '',
    description: '',
    category: '',
    priority: 'Medium',
  },
  submitLabel = 'Submit Issue',
  submittingLabel = 'Submitting...',
  onSubmit,
  onCancel,
}) {
  const [formData, setFormData] = useState({
    title: initialValues.title ?? '',
    description: initialValues.description ?? '',
    category: initialValues.category ?? '',
    priority: initialValues.priority ?? 'Medium',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (apiError) {
      setApiError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setApiError('');

    const validationErrors = validateIssueForm(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        priority: formData.priority,
      });
    } catch (error) {
      setApiError(error?.message || 'Unable to save issue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <AlertBanner message={apiError} />

      <FormField
        id="title"
        label="Issue Title"
        type="text"
        value={formData.title}
        onChange={handleChange('title')}
        error={errors.title}
        placeholder="e.g., Broken projector in Lecture Hall 204"
        disabled={submitting}
        required
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="category" className="block text-sm font-semibold text-navy">
            Category
          </label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange('category')}
            disabled={submitting}
            required
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? 'category-error' : undefined}
            className={`w-full rounded-xl border bg-cream/60 px-3.5 py-2.5 text-sm text-navy transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
              errors.category
                ? 'border-coral focus:border-coral focus:ring-coral/30'
                : 'border-navy/20 hover:border-navy/35 focus:border-navy focus:ring-coral/35'
            }`}
          >
            <option value="">Select a category</option>
            {ISSUE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.category && (
            <p id="category-error" className="text-xs font-medium text-red-700">
              {errors.category}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="priority" className="block text-sm font-semibold text-navy">
            Priority
          </label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleChange('priority')}
            disabled={submitting}
            required
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={errors.priority ? 'priority-error' : undefined}
            className={`w-full rounded-xl border bg-cream/60 px-3.5 py-2.5 text-sm text-navy transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
              errors.priority
                ? 'border-coral focus:border-coral focus:ring-coral/30'
                : 'border-navy/20 hover:border-navy/35 focus:border-navy focus:ring-coral/35'
            }`}
          >
            {ISSUE_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          {errors.priority && (
            <p id="priority-error" className="text-xs font-medium text-red-700">
              {errors.priority}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="description" className="block text-sm font-semibold text-navy">
            Description
          </label>
          <span className="text-xs text-navy/60">
            {formData.description.trim().length}/2000
          </span>
        </div>
        <textarea
          id="description"
          name="description"
          rows={5}
          value={formData.description}
          onChange={handleChange('description')}
          placeholder="Describe the issue location, impact, and any helpful details..."
          disabled={submitting}
          required
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'description-error' : undefined}
          className={`w-full rounded-xl border bg-cream/60 px-3.5 py-2.5 text-sm text-navy placeholder-navy/45 transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            errors.description
              ? 'border-coral focus:border-coral focus:ring-coral/30'
              : 'border-navy/20 hover:border-navy/35 focus:border-navy focus:ring-coral/35'
          }`}
        />
        {errors.description && (
          <p id="description-error" className="text-xs font-medium text-red-700">
            {errors.description}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-xl border border-navy/20 bg-cream px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-navy/5 focus:outline-none focus:ring-2 focus:ring-navy/30 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-coral px-6 py-2.5 text-sm font-semibold text-navy shadow-sm transition-colors hover:bg-coral-hover focus:outline-none focus:ring-2 focus:ring-coral/45 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && (
            <span className="h-4 w-4 rounded-full border-2 border-navy/30 border-t-navy animate-spin" />
          )}
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
