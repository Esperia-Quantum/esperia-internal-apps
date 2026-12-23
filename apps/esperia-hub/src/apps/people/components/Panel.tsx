import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@esperia/shared-ux';

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'bg-card text-card-foreground rounded-2xl border shadow-[0_1px_2px_rgb(0_0_0/0.03)]',
        className,
      )}
      {...props}
    />
  );
}

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-[15px] leading-tight font-semibold">{title}</h2>
        {description && <p className="text-muted-foreground mt-1 text-[13px]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const TONES = {
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  neutral: 'bg-neutral-soft text-neutral',
} as const;
export type Tone = keyof typeof TONES;

export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('bg-muted animate-pulse rounded-lg', className)} />;
}

/** A headline number. With `to`, the whole tile is a link. */
export function Kpi({
  label,
  value,
  hint,
  icon,
  to,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  to?: string;
}) {
  const body = (
    <Panel className="hover:border-ring/50 h-full p-5 transition-colors">
      <div className="flex items-start justify-between">
        <p className="text-muted-foreground text-[13px] font-semibold">{label}</p>
        <span aria-hidden className="text-muted-foreground [&_svg]:size-[18px]">
          {icon}
        </span>
      </div>
      <p className="font-display mt-3 text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
    </Panel>
  );
  return to ? (
    <Link to={to} className="block rounded-2xl focus-visible:outline-offset-4">
      {body}
    </Link>
  ) : (
    body
  );
}
