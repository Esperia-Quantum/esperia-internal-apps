import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  BadgeCheck,
  Cake,
  CircleDashed,
  ClipboardList,
  MessageSquareWarning,
  PartyPopper,
  Send,
} from 'lucide-react';
import {
  MISSING_RECORD_LABELS,
  PROFILE_RECORDS,
  PROFILE_STATUSES,
  PROFILE_STATUS_LABELS,
  formatDateTime,
  relativeDays,
  type AuditLogEntry,
  type ProfileRecord,
  type ProfileStatus,
  type UpcomingDate,
} from '@esperia/shared';
import { Button } from '@esperia/shared-ux/components/ui/button';

import { Panel, PanelHeader, StatusBadge, type Tone } from './Panel';

function CardMessage({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="bg-muted text-muted-foreground mb-3 flex size-11 items-center justify-center rounded-full [&_svg]:size-5">
        {icon}
      </div>
      <p className="text-sm font-semibold">{title}</p>
      {description && (
        <p className="text-muted-foreground mt-1 max-w-sm text-[13px]">{description}</p>
      )}
    </div>
  );
}

export function CardError({ what }: { what: string }) {
  return (
    <p role="alert" className="text-destructive px-5 py-6 text-sm">
      Couldn't load {what}. Refresh the page to try again.
    </p>
  );
}

const STATUS_STYLE: Record<ProfileStatus, { tone: Tone; icon: ReactNode }> = {
  verified: { tone: 'success', icon: <BadgeCheck aria-hidden /> },
  submitted: { tone: 'info', icon: <Send aria-hidden /> },
  'changes-requested': { tone: 'warning', icon: <MessageSquareWarning aria-hidden /> },
  draft: { tone: 'neutral', icon: <CircleDashed aria-hidden /> },
};

export function ProfileStatusCard({ counts }: { counts: Record<ProfileStatus, number> }) {
  return (
    <Panel>
      <PanelHeader title="Profile status" description="Where each profile stands" />
      <ul className="divide-y">
        {PROFILE_STATUSES.map((status) => (
          <li key={status} className="flex items-center justify-between px-5 py-3.5">
            <StatusBadge tone={STATUS_STYLE[status].tone}>
              {STATUS_STYLE[status].icon}
              {PROFILE_STATUS_LABELS[status]}
            </StatusBadge>
            <span className="text-sm font-semibold tabular-nums">{counts[status]}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function MissingRecordsCard({ counts }: { counts: Record<ProfileRecord, number> }) {
  return (
    <Panel>
      <PanelHeader title="Missing records" description="Active employees who haven't filled in…" />
      <ul className="divide-y">
        {PROFILE_RECORDS.map((record) => (
          <li key={record} className="flex items-center justify-between px-5 py-3 text-sm">
            <span>{MISSING_RECORD_LABELS[record]}</span>
            <StatusBadge tone={counts[record] ? 'warning' : 'success'}>
              {counts[record] || 'All set'}
            </StatusBadge>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function UpcomingRow({
  icon,
  name,
  detail,
  inDays,
}: {
  icon: ReactNode;
  name: string;
  detail?: string;
  inDays: number;
}) {
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
      <span className="min-w-0 truncate font-semibold">
        <span className="mr-2 inline-block -translate-y-px align-middle [&_svg]:size-4">
          {icon}
        </span>
        {name}
        {detail && <span className="text-muted-foreground font-normal"> · {detail}</span>}
      </span>
      <span className="text-muted-foreground shrink-0 text-xs">{relativeDays(inDays)}</span>
    </li>
  );
}

export function ComingUpCard({
  birthdays,
  anniversaries,
}: {
  /** Empty when the person can't see dates of birth. */
  birthdays: UpcomingDate[];
  anniversaries: UpcomingDate[];
}) {
  return (
    <Panel>
      <PanelHeader title="Coming up" description="Next 30 days" />
      {birthdays.length + anniversaries.length === 0 ? (
        <CardMessage
          icon={<Cake aria-hidden />}
          title="Nothing coming up"
          description="Birthdays and work anniversaries will appear here."
        />
      ) : (
        <ul className="divide-y">
          {birthdays.map((b) => (
            <UpcomingRow
              key={`b-${b.employeeId}`}
              icon={<Cake className="text-[var(--cat-2)]" role="img" aria-label="Birthday" />}
              name={b.name}
              inDays={b.inDays}
            />
          ))}
          {anniversaries.map((a) => (
            <UpcomingRow
              key={`a-${a.employeeId}`}
              icon={
                <PartyPopper
                  className="text-[var(--cat-4)]"
                  role="img"
                  aria-label="Work anniversary"
                />
              }
              name={a.name}
              detail={`${a.years} yr${a.years > 1 ? 's' : ''}`}
              inDays={a.inDays}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

const ACTION_TEXT: Record<AuditLogEntry['action'], string> = {
  'roles.updated': 'changed the roles of',
  'user.disabled': 'disabled the account of',
};

export function RecentActivityCard({
  entries,
  loading,
  error,
}: {
  entries: (AuditLogEntry & { id: string })[];
  loading: boolean;
  error: Error | null;
}) {
  return (
    <Panel className="lg:col-span-3">
      <PanelHeader
        title="Recent activity"
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/users">View audit log</Link>
          </Button>
        }
      />
      {error ? (
        <CardError what="recent activity" />
      ) : loading ? null : entries.length === 0 ? (
        <CardMessage icon={<ClipboardList aria-hidden />} title="No activity yet" />
      ) : (
        <ul className="divide-y">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
            >
              <p className="min-w-0">
                <span className="font-semibold">{entry.actorEmail || 'System'}</span>{' '}
                {ACTION_TEXT[entry.action] ?? entry.action}{' '}
                <span className="font-semibold">{entry.targetEmail}</span>
              </p>
              <span className="text-muted-foreground text-xs">{formatDateTime(entry.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
