import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ApplicationForm from '../components/applications/ApplicationForm';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';
import PageHeader from '../components/common/PageHeader';
import { useApplication } from '../hooks/useApplication';
import { updateApplication } from '../services/applicationService';
import { toFormValues } from '../utils/applicationPayload';

export default function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, loading, error, refetch } = useApplication(id);

  const initialValues = useMemo(() => (application ? toFormValues(application) : null), [application]);

  let content;
  if (loading && !application) {
    content = <LoadingSpinner label="Loading application…" />;
  } else if (error) {
    content = <ErrorMessage title="Could not load this application" message={error.message} onRetry={refetch} />;
  } else if (initialValues) {
    const handleSubmit = async (payload) => {
      await updateApplication(id, payload);
      navigate(`/applications/${id}`);
    };

    content = (
      <ApplicationForm
        key={application._id}
        initialValues={initialValues}
        submitLabel="Save changes"
        cancelTo={`/applications/${id}`}
        onSubmit={handleSubmit}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to={`/applications/${id}`}
        className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to application
      </Link>
      <PageHeader title="Edit application" description="Update the details, status or interview date." />
      {content}
    </div>
  );
}
