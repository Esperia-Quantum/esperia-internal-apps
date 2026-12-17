import type { RouteObject } from 'react-router';
import { getModule } from '@esperia/shared';

import { RequirePermission } from '@/features/auth/RequirePermission';

const erpModule = getModule('admins');

export const adminsRoutes: RouteObject = {
  path: erpModule.path,
  element: <RequirePermission permission={erpModule.requiredPermission} label={erpModule.label} />,
  children: [
    {
      index: true,
      lazy: async () => ({ Component: (await import('./pages/UsersPage')).default }),
    },
  ],
};
