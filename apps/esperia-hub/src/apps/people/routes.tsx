import type { RouteObject } from 'react-router';

import { RequirePermission } from '@/features/auth/RequirePermission';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PeopleShell } from './PeopleShell';

export const peopleRoutes: RouteObject = {
  path: 'people',
  element: <PeopleShell />,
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
