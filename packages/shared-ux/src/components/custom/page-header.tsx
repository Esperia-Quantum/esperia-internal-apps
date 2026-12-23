import type { ReactNode } from 'react';

import { cn } from '@esperia/shared-ux/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** A short line above the title, such as a greeting. */
  kicker?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, kicker, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-4 pb-6', className)}>
      <div className="space-y-1">
        {kicker && <p className="text-primary text-sm leading-none font-semibold">{kicker}</p>}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
