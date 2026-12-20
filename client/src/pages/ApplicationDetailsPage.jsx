import {
  ArrowLeft,
  Building2,
  Calendar,
  CalendarClock,
  ExternalLink,
  FileText,
  MapPin,
  Pencil,
  Trash2,
  Wallet,
  Briefcase,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../components/applications/StatusBadge';
import Button from '../components/common/Button';
import ConfirmationModal from '../components/common/ConfirmationModal';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useApplication } from '../hooks/useApplication';
import { deleteApplication } from '../services/applicationService';
import { toApiError } from '../utils/apiError';
import { buttonClass, cn } from '../utils/classNames';
import { formatDate, formatDateTime, formatRelativeDay, formatSalary } from '../utils/formatters';

const CARD = 'card p-6';

function Field({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-1 break-words text-sm text-slate-900">{children}</dd>
      </div>
    </div>
  );
}

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, loading, error, refetch } = useApplication(id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  if (loading && !application) return <LoadingSpinner label="Loading application…" />;

  if (error) {
    // A 404 means the record is missing or belongs to another account. Retrying will not help.
    if (error.status === 404) {
      return (
        <div className="mx-auto max-w-3xl space-y-6">
          <BackLink />
          <div className="card">
            <EmptyState
              title="Application not found"
              description="This application may have been deleted, or the link is incorrect."
              action={
                <Link to="/applications" className={buttonClass('secondary')}>
                  Back to applications
                </Link>
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <BackLink />
        <ErrorMessage title="Could not load this application" message={error.message} onRetry={refetch} />
      </div>
    );
  }

  if (!application) return null;

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteApplication(application._id);
      navigate('/applications', { replace: true });
    } catch (err) {
      setDeleteError(toApiError(err).message);
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const interviewDate = application.interviewDate ? new Date(application.interviewDate) : null;
  const interviewUpcoming = interviewDate && interviewDate > new Date();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <BackLink />

      {deleteError && <ErrorMessage title="Could not delete the application" message={deleteError} />}

      <section className={cn(CARD, 'flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between')}>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="truncate text-2xl font-semibold text-slate-900">{application.company}</h2>
            <StatusBadge status={application.status} />
          </div>
          <p className="text-base text-slate-600">{application.position}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Link to={`/applications/${application._id}/edit`} className={buttonClass('secondary')}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Link>
          <Button variant="danger" icon={Trash2} onClick={() => setConfirmOpen(true)}>
            Delete
          </Button>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={CARD} aria-labelledby="overview-title">
          <h3 id="overview-title" className="mb-5 text-base font-semibold text-slate-900">
            Overview
          </h3>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Field icon={Building2} label="Company">{application.company}</Field>
            <Field icon={Briefcase} label="Job type">{application.jobType}</Field>
            <Field icon={MapPin} label="Location">{application.location || '—'}</Field>
            <Field icon={Wallet} label="Salary (annual)">{formatSalary(application.salary)}</Field>
            <Field icon={Calendar} label="Applied on">{formatDate(application.applicationDate)}</Field>
            <Field icon={ExternalLink} label="Job posting">
              {application.jobUrl ? (
                <a
                  href={application.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Open posting
                </a>
              ) : (
                '—'
              )}
            </Field>
          </dl>
        </section>

        <section className={CARD} aria-labelledby="status-title">
          <h3 id="status-title" className="mb-5 text-base font-semibold text-slate-900">
            Status and interview
          </h3>
          <dl className="grid gap-5">
            <Field icon={FileText} label="Current status">
              <StatusBadge status={application.status} />
            </Field>
            <Field icon={CalendarClock} label="Interview">
              {interviewDate ? (
                <>
                  <span>{formatDateTime(application.interviewDate)}</span>
                  {interviewUpcoming && (
                    <span className="mt-1 block text-xs font-medium text-amber-700">{formatRelativeDay(application.interviewDate)}</span>
                  )}
                </>
              ) : (
                'Not scheduled'
              )}
            </Field>
            <Field icon={Calendar} label="Last updated">{formatDateTime(application.updatedAt)}</Field>
          </dl>
        </section>
      </div>

      <section className={CARD} aria-labelledby="description-title">
        <h3 id="description-title" className="mb-3 text-base font-semibold text-slate-900">
          Job description
        </h3>
        <p className="whitespace-pre-line text-sm leading-6 text-slate-700">
          {application.description || 'No description saved.'}
        </p>
      </section>

      <section className={CARD} aria-labelledby="notes-title">
        <h3 id="notes-title" className="mb-3 text-base font-semibold text-slate-900">
          Notes
        </h3>
        <p className="whitespace-pre-line text-sm leading-6 text-slate-700">{application.notes || 'No notes yet.'}</p>
      </section>

      <ConfirmationModal
        open={confirmOpen}
        title="Delete this application?"
        message={`"${application.position}" at ${application.company} will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete application"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/applications" className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to applications
    </Link>
  );
}
