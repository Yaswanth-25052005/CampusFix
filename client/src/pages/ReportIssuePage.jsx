import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import IssueForm from '../components/IssueForm.jsx';
import issueService from '../services/issueService.js';

export default function ReportIssuePage() {
  const navigate = useNavigate();

  const handleCreateIssue = async (payload) => {
    const data = await issueService.createIssue(payload);
    const createdId = data?.issue?._id;
    if (createdId) {
      navigate(`/issues/${createdId}`, {
        replace: true,
        state: { justCreated: true },
      });
    } else {
      navigate('/issues', { replace: true });
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Report a Campus Issue
            </h1>
            <p className="text-sm text-navy/75">
              Provide clear details so campus maintenance teams can respond quickly.
            </p>
          </div>
          <Link
            to="/issues"
            className="shrink-0 text-sm font-semibold text-navy underline decoration-coral decoration-2 underline-offset-4 hover:text-navy-light"
          >
            Back to My Issues
          </Link>
        </div>

        <section className="rounded-2xl border border-navy/15 bg-cream-card p-6 shadow-md sm:p-8">
          <IssueForm
            submitLabel="Submit Issue"
            submittingLabel="Submitting Issue..."
            onSubmit={handleCreateIssue}
            onCancel={() => navigate('/issues')}
          />
        </section>
      </div>
    </DashboardLayout>
  );
}
