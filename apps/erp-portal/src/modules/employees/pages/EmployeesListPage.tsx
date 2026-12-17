import { Users } from 'lucide-react';
import {
  COUNTRIES,
  GENDER_LABELS,
  formatDate,
  fullName,
  type EmploymentStatus,
} from '@esperia/shared';
import { EmptyState, FullPageSpinner, PageHeader } from '@esperia/shared-ux';
import { Badge } from '@esperia/shared-ux/components/ui/badge';
import { Card, CardContent } from '@esperia/shared-ux/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@esperia/shared-ux/components/ui/table';

import { useEmployees } from '@/lib/use-employees';

const STATUS_VARIANT: Record<EmploymentStatus, 'default' | 'secondary' | 'outline'> = {
  active: 'default',
  'on-leave': 'secondary',
  terminated: 'outline',
};

export default function EmployeesListPage() {
  const { employees, loading, error } = useEmployees();

  return (
    <>
      <PageHeader title="Employees" description="Company directory." />
      {loading ? (
        <FullPageSpinner />
      ) : error ? (
        <EmptyState title="Could not load employees" description={error.message} />
      ) : employees.length === 0 ? (
        <EmptyState icon={<Users />} title="No employees yet" />
      ) : (
        <Card className="py-2">
          <CardContent className="px-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <div className="font-medium">{fullName(e)}</div>
                      <div className="text-muted-foreground text-xs">{e.email}</div>
                    </TableCell>
                    <TableCell>{e.title}</TableCell>
                    <TableCell>{e.department}</TableCell>
                    <TableCell>{COUNTRIES[e.country]?.name ?? e.country}</TableCell>
                    <TableCell>{e.gender ? GENDER_LABELS[e.gender] : '—'}</TableCell>
                    <TableCell>{formatDate(e.joinedOn)}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[e.status]}>{e.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}
