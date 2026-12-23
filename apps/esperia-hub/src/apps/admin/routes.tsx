import type { RouteObject } from 'react-router';
import { getModule } from '@esperia/shared';

import { AppShell } from '@/features/app-shell/AppShell';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { AdminHome } from './AdminHome';
import { ADMIN_NAV } from './nav';

const users = getModule('admins');
const finance = getModule('finance');

export const adminRoutes: RouteObject = {
  path: 'admin',
  element: <AppShell appName="Esperia Admin" sections={ADMIN_NAV} />,
  children: [
    { index: true, element: <AdminHome /> },
    {
      path: users.path,
      element: <RequirePermission permission={users.requiredPermission} label={users.label} />,
      children: [
        {
          index: true,
          lazy: async () => ({ Component: (await import('./users/pages/UsersPage')).default }),
        },
      ],
    },
    {
      path: finance.path,
      element: <RequirePermission permission={finance.requiredPermission} label={finance.label} />,
      children: [
        {
          index: true,
          lazy: async () => ({
            Component: (await import('./finance/pages/FinanceDashboardPage')).default,
          }),
        },
      ],
    },
  ],
};
