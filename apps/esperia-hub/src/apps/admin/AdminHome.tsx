import { Navigate } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { getAccessibleModules } from '@esperia/shared';
import { EmptyState } from '@esperia/shared-ux';

import { useAuth } from '@/features/auth/auth-context';

/** `/admin` opens the first section the person may use. */
export function AdminHome() {
  const { roles } = useAuth();
  const [first] = getAccessibleModules(roles);
  if (!first) {
    return (
      <EmptyState
        icon={<ShieldAlert />}
        title="No admin access"
        description="Ask an org admin if you need access to users, roles or finance."
      />
    );
  }
  return <Navigate to={first.path} replace />;
}
