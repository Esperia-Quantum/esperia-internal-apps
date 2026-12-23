import { createBrowserRouter } from 'react-router';

import { adminRoutes } from '@/apps/admin/routes';
import { peopleRoutes } from '@/apps/people/routes';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { LauncherPage } from '@/pages/LauncherPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      // The app launcher is full screen; each app under it has its own layout and URL prefix.
      { index: true, element: <LauncherPage /> },
      peopleRoutes,
      adminRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
