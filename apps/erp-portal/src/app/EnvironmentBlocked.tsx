import { ShieldAlert } from 'lucide-react';

import type { EnvironmentProblem } from '@/lib/environment';

export function EnvironmentBlocked({ problem }: { problem: EnvironmentProblem }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-red-50 p-6 dark:bg-red-950/40">
      <div className="w-full max-w-xl space-y-4 rounded-xl border border-red-300 bg-white p-6 shadow-sm dark:border-red-800 dark:bg-neutral-900">
        <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
          <ShieldAlert className="size-6" />
          <h1 className="text-lg font-semibold">{problem.title}</h1>
        </div>
        <p className="text-sm">{problem.detail}</p>
        <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs whitespace-pre-wrap">
          {problem.fix}
        </pre>
      </div>
    </div>
  );
}
