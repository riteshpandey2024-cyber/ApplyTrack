import { Navigate, Outlet } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';

// Login and register pages. Signed-in users are sent to the dashboard.
export default function GuestRoute() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <LoadingSpinner label="Checking your session…" fullPage />;
  }

  if (status === 'authenticated') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
