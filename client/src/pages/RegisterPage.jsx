import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/layout/AuthShell';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';
import FormField from '../components/common/FormField';
import PasswordInput from '../components/common/PasswordInput';
import { useAuth } from '../hooks/useAuth';
import { toApiError } from '../utils/apiError';
import { inputClass } from '../utils/classNames';
import { validateRegister } from '../utils/validators';

const EMPTY_VALUES = { name: '', email: '', password: '', confirmPassword: '' };

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState(EMPTY_VALUES);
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

    const validation = validateRegister(values);
    setErrors(validation);
    setServerError(null);
    if (Object.values(validation).some(Boolean)) return;

    setSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      navigate('/', { replace: true });
    } catch (error) {
      const apiError = toApiError(error);
      setServerError(apiError);
      setErrors(apiError.fieldErrors);
      setSubmitting(false);
    }
  };

  const fieldError = (name) => (errors[name] ? `register-${name}-error` : undefined);

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start tracking your job search in minutes"
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Log in
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {serverError && <ErrorMessage title="Could not create your account" message={serverError.message} />}

        <FormField id="register-name" label="Full name" required error={errors.name}>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.name) || undefined}
            aria-describedby={fieldError('name')}
            className={inputClass(Boolean(errors.name))}
          />
        </FormField>

        <FormField id="register-email" label="Email address" required error={errors.email}>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={fieldError('email')}
            className={inputClass(Boolean(errors.email))}
            placeholder="you@example.com"
          />
        </FormField>

        <FormField id="register-password" label="Password" required error={errors.password}>
          <PasswordInput
            id="register-password"
            name="password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            hasError={Boolean(errors.password)}
            describedBy={fieldError('password')}
            placeholder="At least 8 characters"
          />
          {!errors.password && <p className="text-xs text-slate-500">Use 8 or more characters, with a letter and a number.</p>}
        </FormField>

        <FormField id="register-confirmPassword" label="Confirm password" required error={errors.confirmPassword}>
          <PasswordInput
            id="register-confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            hasError={Boolean(errors.confirmPassword)}
            describedBy={fieldError('confirmPassword')}
          />
        </FormField>

        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
