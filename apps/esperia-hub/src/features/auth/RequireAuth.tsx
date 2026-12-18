import { Navigate, Outlet, useLocation } from 'react-router';
import { FullPageSpinner } from '@esperia/shared-ux';

import { useAuth } from './auth-context';

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
