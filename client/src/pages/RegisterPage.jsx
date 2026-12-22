import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthPageFrame } from '../components/auth/AuthPageFrame';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { getAuthErrorMessage, getAuthFieldErrors } from '../api/auth.api';
import { useAuth } from '../context/useAuth';

function validate(values) {
  const errors = {};
  if (values.displayName.trim().length < 1 || values.displayName.trim().length > 80) {
    errors.displayName = 'Name must be between 1 and 80 characters.';
  }
  if (
    values.email.trim().length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
  ) {
    errors.email = 'Enter a valid email address.';
  }
  if (values.password.length < 8 || values.password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters.';
  }
  return errors;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, authError, retryAuth } = useAuth();
  const [values, setValues] = useState({
    displayName: '',
    email: '',
    password: '',
  });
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
      await register({
        displayName: values.displayName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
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
      title="Create account"
      authError={authError}
      onRetryAuth={retryAuth}
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Sign in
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
          id="register-display-name"
          label="Name"
          type="text"
          autoComplete="name"
          maxLength={80}
          required
          value={values.displayName}
          error={fieldErrors.displayName}
          onChange={(event) => updateField('displayName', event.target.value)}
        />
        <Input
          id="register-email"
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
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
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
          {pending ? 'Creating...' : 'Create account'}
        </Button>
      </form>
    </AuthPageFrame>
  );
}
