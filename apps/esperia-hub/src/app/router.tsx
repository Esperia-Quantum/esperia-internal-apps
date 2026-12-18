import { createBrowserRouter } from 'react-router';

import { RequireAuth } from '@/features/auth/RequireAuth';
import { adminsRoutes } from '@/modules/admins/routes';
import { employeesRoutes } from '@/modules/employees/routes';
import { financeRoutes } from '@/modules/finance/routes';
import { hrRoutes } from '@/modules/hr/routes';
import { DashboardPage } from '@/pages/DashboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AppLayout } from './AppLayout';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          employeesRoutes,
          hrRoutes,
          financeRoutes,
          adminsRoutes,
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
