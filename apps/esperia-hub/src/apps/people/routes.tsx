import type { RouteObject } from 'react-router';

import { AppShell } from '@/features/app-shell/AppShell';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PEOPLE_NAV } from './nav';

export const peopleRoutes: RouteObject = {
  path: 'people',
  element: <AppShell appName="Esperia People" sections={PEOPLE_NAV} />,
  children: [
    {
      index: true,
      lazy: async () => ({ Component: (await import('./pages/DashboardPage')).default }),
    },
    {
      path: 'employees',
      element: <RequirePermission permission="directory:read" label="Employees" />,
      children: [
        {
          index: true,
          lazy: async () => ({ Component: (await import('./pages/EmployeesPage')).default }),
        },
      ],
    },
    { path: '*', element: <NotFoundPage /> },
  ],
};
