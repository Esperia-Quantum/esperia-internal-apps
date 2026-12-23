import { RouterProvider } from 'react-router';

import { AuthProvider } from '@/features/auth/AuthProvider';
import { ThemeProvider } from '@/lib/ThemeProvider';
import { ProductionBanner } from './ProductionBanner';
import { router } from './router';
import { ThemedToaster } from './ThemedToaster';

export function App() {
  return (
    <ThemeProvider>
      <ProductionBanner />
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
      <ThemedToaster />
    </ThemeProvider>
  );
}
