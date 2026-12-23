import { RouterProvider } from 'react-router';
import { Toaster } from '@esperia/shared-ux/components/ui/sonner';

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
      <Toaster
        theme="light"
        position="top-right"
        offset={{ top: 72, right: 16 }}
        mobileOffset={{ top: 72, left: 12, right: 12 }}
        richColors
        closeButton
      />
    </>
  );
}
