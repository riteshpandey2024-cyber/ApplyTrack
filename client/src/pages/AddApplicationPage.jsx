import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ApplicationForm from '../components/applications/ApplicationForm';
import PageHeader from '../components/common/PageHeader';
import { createApplication } from '../services/applicationService';
import { emptyFormValues } from '../utils/applicationPayload';

export default function AddApplicationPage() {
  const navigate = useNavigate();
  const initialValues = useMemo(() => emptyFormValues(), []);

  const handleSubmit = async (payload) => {
    const application = await createApplication(payload);
    navigate(`/applications/${application._id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/applications" className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to applications
      </Link>
      <PageHeader title="Add application" description="Record a role you have applied for, or plan to apply for." />
      <ApplicationForm
        initialValues={initialValues}
        submitLabel="Create application"
        cancelTo="/applications"
        onSubmit={handleSubmit}
      />
    </div>
  );
}
