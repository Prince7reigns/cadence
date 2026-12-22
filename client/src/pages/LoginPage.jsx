import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthPageFrame } from '../components/auth/AuthPageFrame';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { getAuthErrorMessage, getAuthFieldErrors } from '../api/auth.api';
import { useAuth } from '../context/useAuth';

function validate(values) {
  const errors = {};
  if (
    values.email.trim().length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
  ) {
    errors.email = 'Enter a valid email address.';
  }
  if (values.password.length < 1 || values.password.length > 72) {
    errors.password = 'Password must be between 1 and 72 characters.';
  }
  return errors;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, authError, retryAuth } = useAuth();
  const [values, setValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [pending, setPending] = useState(false);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setAlert('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(values);
    setFieldErrors(validationErrors);
    setAlert('');
    if (Object.keys(validationErrors).length > 0) return;

    setPending(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      navigate('/', { replace: true });
    } catch (error) {
      const serverErrors = getAuthFieldErrors(error);
      setFieldErrors(serverErrors);
      setAlert(
        error.response?.status === 400 && Object.keys(serverErrors).length > 0
          ? ''
          : getAuthErrorMessage(error)
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthPageFrame
      title="Sign in to Cadence"
      authError={authError}
      onRetryAuth={retryAuth}
      footer={
        <>
          Need an account?{' '}
          <Link
            to="/register"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Create account
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {alert && (
          <p
            className="rounded-md border border-[var(--color-alert)] bg-[var(--color-alert-wash)] px-3 py-2.5 text-xs text-[var(--text-primary)]"
            role="alert"
          >
            {alert}
          </p>
        )}
        <Input
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          maxLength={120}
          required
          value={values.email}
          error={fieldErrors.email}
          onChange={(event) => updateField('email', event.target.value)}
        />
        <Input
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          maxLength={72}
          required
          value={values.password}
          error={fieldErrors.password}
          onChange={(event) => updateField('password', event.target.value)}
        />
        <Button
          type="submit"
          variant="primary"
          className="h-10 w-full"
          data-perch="focus"
          disabled={pending}
        >
          {pending ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </AuthPageFrame>
  );
}
