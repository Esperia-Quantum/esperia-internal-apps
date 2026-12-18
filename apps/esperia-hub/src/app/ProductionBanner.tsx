import { TriangleAlert } from 'lucide-react';

import { firebaseProjectId, isLocalProductionSession } from '@/lib/environment';

/** Always-visible warning when a local machine is connected to real data. */
export function ProductionBanner() {
  if (!isLocalProductionSession) return null;
  return (
    <div
      role="alert"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-red-600 px-4 py-1.5 text-sm font-semibold text-white"
    >
      <TriangleAlert className="size-4" />
      PRODUCTION DATA: local dev server connected to “{firebaseProjectId}”. Changes are real.
    </div>
  );
}
