import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';

function AuthLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <p className="text-sm text-[var(--text-secondary)]" role="status">
        Checking session...
      </p>
    </main>
  );
}

export function ProtectedRoute({ children }) {
  const { user, loading, authError, retryAuth } = useAuth();

  if (loading) return <AuthLoading />;
  if (authError && !user) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Panel accent="alert" className="w-full max-w-[380px] space-y-4 p-5">
          <p className="text-sm text-[var(--text-primary)]" role="alert">
            {authError}
          </p>
          <Button type="button" data-perch="focus" onClick={retryAuth}>
            Retry
          </Button>
        </Panel>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children || <Outlet />;
}

export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoading />;
  if (user) return <Navigate to="/" replace />;
  return children;
}
