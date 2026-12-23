import { CircleDashed, FileClock, Send, Users } from 'lucide-react';
import {
  EMPLOYMENT_TYPE_LABELS,
  averageCompletion,
  countBy,
  greeting,
  joinedWithin,
  missingRecordCounts,
  pendingDocumentCount,
  profileStatusCounts,
  upcomingAnniversaries,
  upcomingBirthdays,
} from '@esperia/shared';
import { PageHeader } from '@esperia/shared-ux';

import { useAuth } from '@/features/auth/auth-context';
import { usePerson } from '@/features/auth/use-person';
import { useEmployees } from '@/lib/use-employees';
import { useEmployeeProfiles, useRecentActivity } from '../api';
import { DonutChart, HBarChart } from '../components/charts';
import {
  CardError,
  ComingUpCard,
  MissingRecordsCard,
  ProfileStatusCard,
  RecentActivityCard,
} from '../components/DashboardCards';
import { Kpi, Panel, PanelHeader, Skeleton } from '../components/Panel';

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading the dashboard">
      <Skeleton className="h-16 w-80" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

/** Esperia People's home: headcount and, for HR, how complete employee records are. */
export default function DashboardPage() {
  const { can } = useAuth();
  const { firstName } = usePerson();
  const canSeeProfiles = can('hr:read');
  const employees = useEmployees();
  const profiles = useEmployeeProfiles(canSeeProfiles);
  const activity = useRecentActivity(can('audit:read'));

  const header = (
    <PageHeader
      kicker={`${greeting()}, ${firstName}`}
      title="People overview"
      description={
        canSeeProfiles
          ? 'Headcount and how complete employee records are.'
          : 'Headcount across the company.'
      }
    />
  );

  if (employees.loading || profiles.loading) return <DashboardSkeleton />;
  if (employees.error) {
    return (
      <>
        {header}
        <Panel>
          <CardError what="employees" />
        </Panel>
      </>
    );
  }

  const active = employees.employees.filter((e) => e.status === 'active');
  const inactive = employees.employees.length - active.length;
  const activeIds = new Set(active.map((e) => e.id));
  const activeProfiles = profiles.items.filter((p) => activeIds.has(p.employeeId));
  const statusCounts = profileStatusCounts(activeProfiles);
  const joined = joinedWithin(active, 30);

  return (
    <>
      {header}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Active employees"
          value={active.length}
          hint={`${joined} joined in the last 30 days${inactive ? ` · ${inactive} inactive` : ''}`}
          to="/people/employees"
          icon={<Users />}
        />
        {canSeeProfiles && !profiles.error && (
          <>
            <Kpi
              label="Average profile completion"
              value={`${averageCompletion(activeProfiles)}%`}
              hint="Across active employees"
              icon={<CircleDashed />}
            />
            <Kpi
              label="Awaiting your review"
              value={statusCounts.submitted}
              hint="Profiles submitted by employees"
              icon={<Send />}
            />
            <Kpi
              label="Documents to verify"
              value={pendingDocumentCount(activeProfiles)}
              hint="Uploaded, not yet reviewed"
              icon={<FileClock />}
            />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Headcount by department" description="Active employees" />
          <div className="p-5">
            <DonutChart items={countBy(active, (e) => e.department)} centerLabel="employees" />
          </div>
        </Panel>
        {canSeeProfiles &&
          (profiles.error ? (
            <Panel>
              <PanelHeader title="Profile status" />
              <CardError what="profile status" />
            </Panel>
          ) : (
            <ProfileStatusCard counts={statusCounts} />
          ))}

        <Panel>
          <PanelHeader title="Employment type" />
          <div className="p-5">
            <HBarChart
              items={countBy(
                active,
                (e) => e.employmentType && EMPLOYMENT_TYPE_LABELS[e.employmentType],
              )}
            />
          </div>
        </Panel>
        {canSeeProfiles && !profiles.error && (
          <MissingRecordsCard counts={missingRecordCounts(activeProfiles)} />
        )}
        <ComingUpCard
          birthdays={upcomingBirthdays(active, activeProfiles)}
          anniversaries={upcomingAnniversaries(active)}
        />

        {can('audit:read') && (
          <RecentActivityCard
            entries={activity.items}
            loading={activity.loading}
            error={activity.error}
          />
        )}
      </div>
    </>
  );
}
