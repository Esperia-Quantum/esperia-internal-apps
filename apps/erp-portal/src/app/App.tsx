import { RouterProvider } from 'react-router';

import { AuthProvider } from '@/features/auth/AuthProvider';
import { ProductionBanner } from './ProductionBanner';
import { router } from './router';

export function App() {
  return (
    <>
      <ProductionBanner />
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </>
  );
}
