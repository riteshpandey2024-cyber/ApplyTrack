import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/layout/AuthShell';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import FormField from '../components/common/FormField';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { toApiError } from '../utils/apiError';
import { inputClass } from '../utils/classNames';
import { validateLogin } from '../utils/validators';

export default function LoginPage() {
  const { login, notice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from?.pathname || '/';

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validateLogin(values);
    setErrors(validation);
    setServerError(null);
    if (Object.values(validation).some(Boolean)) return;

    setSubmitting(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      navigate(destination, { replace: true });
    } catch (error) {
      const apiError = toApiError(error);
      setServerError(apiError);
      setErrors(apiError.fieldErrors);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your applications"
      footer={
        <>
          New to ApplyTrack?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {notice && (
          <p role="status" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800" onClick={clearNotice}>
            {notice}
          </p>
        )}
        {serverError && <ErrorMessage title="Could not log you in" message={serverError.message} />}

        <FormField id="login-email" label="Email address" required error={errors.email}>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className={inputClass(Boolean(errors.email))}
            placeholder="you@example.com"
          />
        </FormField>

        <FormField id="login-password" label="Password" required error={errors.password}>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            hasError={Boolean(errors.password)}
            describedBy={errors.password ? 'login-password-error' : undefined}
          />
        </FormField>

        <Button type="submit" loading={submitting} className="w-full">
          Log in
        </Button>
      </form>
    </AuthShell>
  );
}
