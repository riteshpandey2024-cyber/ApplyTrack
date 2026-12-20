import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import FormField from '../common/FormField';
import { toApiError } from '../../utils/apiError';
import { toPayload } from '../../utils/applicationPayload';
import { buttonClass, inputClass } from '../../utils/classNames';
import { APPLICATION_STATUSES, JOB_TYPES } from '../../utils/constants';
import { validateApplication } from '../../utils/validators';

// Shared by the add and edit pages. `onSubmit` receives the API payload and should throw on failure.
export default function ApplicationForm({ initialValues, submitLabel, cancelTo, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const invalidCount = Object.values(errors).filter(Boolean).length;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
  };

  // Builds the props shared by every control.
  const fieldProps = (name) => {
    const id = `application-${name}`;
    const hasError = Boolean(errors[name]);
    return {
      id,
      name,
      value: values[name],
      onChange: handleChange,
      'aria-invalid': hasError || undefined,
      'aria-describedby': hasError ? `${id}-error` : undefined,
      className: inputClass(hasError),
    };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validateApplication(values);
    setErrors(validation);
    setServerError(null);
    if (Object.values(validation).some(Boolean)) return;

    setSubmitting(true);
    try {
      await onSubmit(toPayload(values));
    } catch (error) {
      const apiError = toApiError(error);
      setServerError(apiError);
      setErrors(apiError.fieldErrors);
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      {serverError && <ErrorMessage title="We could not save this application" message={serverError.message} />}

      {invalidCount > 0 && (
        <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Please fix {invalidCount} highlighted {invalidCount === 1 ? 'field' : 'fields'} and try again.
        </p>
      )}

      <fieldset className="card space-y-5 p-6">
        <legend className="text-base font-semibold text-slate-900">Role</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <FormField id="application-company" label="Company name" required error={errors.company}>
            <input type="text" autoComplete="organization" maxLength={120} {...fieldProps('company')} />
          </FormField>
          <FormField id="application-position" label="Job position" required error={errors.position}>
            <input type="text" maxLength={120} {...fieldProps('position')} />
          </FormField>
          <FormField id="application-location" label="Location" error={errors.location}>
            <input type="text" placeholder="City, or Remote" maxLength={120} {...fieldProps('location')} />
          </FormField>
          <FormField id="application-jobType" label="Job type" error={errors.jobType}>
            <select {...fieldProps('jobType')}>
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </fieldset>

      <fieldset className="card space-y-5 p-6">
        <legend className="text-base font-semibold text-slate-900">Status and compensation</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <FormField id="application-status" label="Status" error={errors.status}>
            <select {...fieldProps('status')}>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="application-salary" label="Salary (annual)" error={errors.salary}>
            <input type="number" inputMode="numeric" min="0" step="any" placeholder="e.g. 1200000" {...fieldProps('salary')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="card space-y-5 p-6">
        <legend className="text-base font-semibold text-slate-900">Dates</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <FormField id="application-applicationDate" label="Application date" required error={errors.applicationDate}>
            <input type="date" {...fieldProps('applicationDate')} />
          </FormField>
          <FormField id="application-interviewDate" label="Interview date and time" error={errors.interviewDate}>
            <input type="datetime-local" {...fieldProps('interviewDate')} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="card space-y-5 p-6">
        <legend className="text-base font-semibold text-slate-900">Details</legend>
        <FormField id="application-jobUrl" label="Job posting URL" error={errors.jobUrl}>
          <input type="url" placeholder="https://" {...fieldProps('jobUrl')} />
        </FormField>
        <FormField id="application-description" label="Job description" error={errors.description}>
          <textarea rows={5} {...fieldProps('description')} />
        </FormField>
        <FormField id="application-notes" label="Notes" error={errors.notes}>
          <textarea rows={4} placeholder="Contacts, referrals, follow-up reminders" {...fieldProps('notes')} />
        </FormField>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link to={cancelTo} className={buttonClass('secondary')}>
          Cancel
        </Link>
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
