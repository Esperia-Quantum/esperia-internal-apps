import { Toaster } from '@esperia/shared-ux/components/ui/sonner';

import { useTheme } from '@/lib/theme-context';

/** Toasts at the top right, below the header, in the person's light or dark theme. */
export function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="top-right"
      offset={{ top: 72, right: 16 }}
      mobileOffset={{ top: 72, left: 12, right: 12 }}
      richColors
      closeButton
    />
  );
}
