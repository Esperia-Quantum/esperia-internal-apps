import { CalendarClock, UserCheck, UserMinus, Users } from 'lucide-react';
import { DEPARTMENTS } from '@esperia/shared';
import { FullPageSpinner, PageHeader, StatCard } from '@esperia/shared-ux';
import { Card, CardContent, CardHeader, CardTitle } from '@esperia/shared-ux/components/ui/card';

import { useEmployees } from '@/lib/use-employees';

export default function HrDashboardPage() {
  const { employees, loading } = useEmployees();
  if (loading) return <FullPageSpinner />;

  const active = employees.filter((e) => e.status === 'active');
  const onLeave = employees.filter((e) => e.status === 'on-leave');
  const leavers = employees.filter((e) => e.status === 'terminated');

  return (
    <>
      <PageHeader title="HR" description="Headcount, onboarding and leave management." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total records" value={employees.length} icon={<Users />} />
        <StatCard label="Active" value={active.length} icon={<UserCheck />} />
        <StatCard label="On leave" value={onLeave.length} icon={<CalendarClock />} />
        <StatCard label="Leavers" value={leavers.length} icon={<UserMinus />} />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Active headcount by department</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {DEPARTMENTS.map((dept) => {
            const count = active.filter((e) => e.department === dept).length;
            const pct = active.length ? (count / active.length) * 100 : 0;
            return (
              <div key={dept} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{dept}</span>
                  <span className="text-muted-foreground">{count}</span>
                </div>
                <div className="bg-muted h-2 rounded-full">
                  <div className="bg-primary h-2 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </>
  );
}
