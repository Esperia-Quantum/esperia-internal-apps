import { Link } from 'react-router';
import { getAccessibleModules } from '@esperia/shared';
import { EmptyState, PageHeader } from '@esperia/shared-ux';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@esperia/shared-ux/components/ui/card';

import { MODULE_ICONS } from '@/app/nav';
import { useAuth } from '@/features/auth/auth-context';

export function DashboardPage() {
  const { user, roles } = useAuth();
  const modules = getAccessibleModules(roles);

  return (
    <>
      <PageHeader
        title={`Welcome${user?.displayName ? `, ${user.displayName}` : ''}`}
        description="Pick a module to get started."
      />
      {roles.length === 0 && (
        <EmptyState
          className="mb-6"
          title="You're signed in as an Employee"
          description="You can use the employee directory. Ask an org admin if you need access to other modules."
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {modules.map((m) => {
          const Icon = MODULE_ICONS[m.id];
          return (
            <Link key={m.id} to={`/${m.path}`} className="group">
              <Card className="group-hover:border-primary/40 h-full transition-colors">
                <CardHeader>
                  <Icon className="text-muted-foreground mb-2 size-5" />
                  <CardTitle>{m.label}</CardTitle>
                  <CardDescription>{m.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </div>
    </>
  );
}
