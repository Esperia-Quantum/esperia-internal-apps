import { Outlet } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import type { Permission } from '@esperia/shared';
import { EmptyState } from '@esperia/shared-ux';

import { useAuth } from './auth-context';

/** Route guard: renders child routes only if the user has `permission`. */
export function RequirePermission({
  permission,
  label,
}: {
  permission: Permission;
  label: string;
}) {
  const { can } = useAuth();

  if (!can(permission)) {
    return (
      <EmptyState
        icon={<ShieldAlert />}
        title={`No access to ${label}`}
        description="Ask an org admin to give your account the required role."
      />
    );
  }
  return <Outlet />;
}
