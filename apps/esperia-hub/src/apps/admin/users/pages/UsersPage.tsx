import { useState } from 'react';
import { useAuth } from '@/features/auth/auth-context';
import { PageHeader } from '@esperia/shared-ux';
import { Button } from '@esperia/shared-ux/components/ui/button';

import { AuditLogTable } from '../components/AuditLogTable';
import { UsersTable } from '../components/UsersTable';

type Tab = 'users' | 'audit';

export default function UsersPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>('users');

  return (
    <>
      <PageHeader
        title="Users & roles"
        description={
          can('users:manage-roles')
            ? 'Assign roles to Esperia Quantum accounts. Changes apply within seconds; no sign-out needed.'
            : 'View user accounts and roles (read-only).'
        }
        actions={
          can('audit:read') && (
            <div className="bg-muted flex rounded-lg p-1">
              {(['users', 'audit'] as const).map((t) => (
                <Button
                  key={t}
                  size="sm"
                  variant={tab === t ? 'secondary' : 'ghost'}
                  className={tab === t ? 'bg-background shadow-sm' : ''}
                  onClick={() => setTab(t)}
                >
                  {t === 'users' ? 'Users' : 'Audit log'}
                </Button>
              ))}
            </div>
          )
        }
      />
      {tab === 'users' ? <UsersTable /> : <AuditLogTable />}
    </>
  );
}
