import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import {
  COLLECTIONS,
  EMPLOYEE_ROLE_DESCRIPTION,
  EMPLOYEE_ROLE_LABEL,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLES,
  normalizeRoles,
  type Role,
  type UserProfile,
} from '@esperia/shared';
import { EmptyState, FullPageSpinner } from '@esperia/shared-ux';
import { Button } from '@esperia/shared-ux/components/ui/button';
import { Card, CardContent } from '@esperia/shared-ux/components/ui/card';
import { Checkbox } from '@esperia/shared-ux/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@esperia/shared-ux/components/ui/table';

import { useAuth } from '@/features/auth/auth-context';
import { db } from '@/lib/firebase';
import { setUserRoles } from '../api';

const sameRoles = (a: readonly Role[], b: readonly Role[]) =>
  a.length === b.length && a.every((r) => b.includes(r));

export function UsersTable() {
  const { user: currentUser, can } = useAuth();
  const canEdit = can('users:manage-roles');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, Role[]>>({});
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, COLLECTIONS.users), orderBy('email'));
    return onSnapshot(q, (snap) => {
      setUsers(
        snap.docs.map((d) => ({
          ...(d.data() as UserProfile),
          roles: normalizeRoles(d.data().roles),
        })),
      );
      setLoading(false);
    });
  }, []);

  function toggle(u: UserProfile, role: Role, checked: boolean) {
    const current = drafts[u.uid] ?? u.roles;
    const next = normalizeRoles(checked ? [...current, role] : current.filter((r) => r !== role));
    setDrafts((d) => ({ ...d, [u.uid]: next }));
  }

  async function save(u: UserProfile) {
    const roles = drafts[u.uid];
    if (!roles) return;
    setError(null);
    setSavingUid(u.uid);
    try {
      await setUserRoles({ uid: u.uid, roles });
      setDrafts(({ [u.uid]: _saved, ...rest }) => rest);
    } catch (err) {
      setError(err instanceof FirebaseError ? err.message : 'Failed to update roles');
    } finally {
      setSavingUid(null);
    }
  }

  if (loading) return <FullPageSpinner />;
  if (users.length === 0) return <EmptyState title="No users yet" />;

  return (
    <>
      {error && <p className="text-destructive mb-4 text-sm">{error}</p>}
      <Card className="py-2">
        <CardContent className="px-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead className="text-center" title={EMPLOYEE_ROLE_DESCRIPTION}>
                  {EMPLOYEE_ROLE_LABEL}
                </TableHead>
                {ROLES.map((r) => (
                  <TableHead key={r} className="text-center" title={ROLE_DESCRIPTIONS[r]}>
                    {ROLE_LABELS[r]}
                  </TableHead>
                ))}
                {canEdit && <TableHead className="w-24" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const draft = drafts[u.uid] ?? u.roles;
                const dirty = !sameRoles(draft, u.roles);
                const isSelf = u.uid === currentUser?.uid;
                return (
                  <TableRow key={u.uid}>
                    <TableCell>
                      <div className="font-medium">
                        {u.displayName}
                        {isSelf && (
                          <span className="text-muted-foreground ml-1 text-xs">(you)</span>
                        )}
                      </div>
                      <div className="text-muted-foreground text-xs">{u.email}</div>
                    </TableCell>
                    <TableCell className="text-center">
                      {/* Implied for every company user; not stored, so it can't be removed. */}
                      <Checkbox
                        aria-label={`${EMPLOYEE_ROLE_LABEL} for ${u.email} (always on)`}
                        checked
                        disabled
                      />
                    </TableCell>
                    {ROLES.map((r) => {
                      // An org admin cannot remove their own org-admin role (also enforced server-side).
                      const locked = isSelf && r === 'org-admin' && u.roles.includes('org-admin');
                      return (
                        <TableCell key={r} className="text-center">
                          <Checkbox
                            aria-label={`${ROLE_LABELS[r]} for ${u.email}`}
                            checked={draft.includes(r)}
                            disabled={!canEdit || locked || savingUid === u.uid}
                            onCheckedChange={(checked) => toggle(u, r, checked === true)}
                          />
                        </TableCell>
                      );
                    })}
                    {canEdit && (
                      <TableCell className="text-right">
                        {dirty && (
                          <Button
                            size="sm"
                            disabled={savingUid === u.uid}
                            onClick={() => void save(u)}
                          >
                            {savingUid === u.uid ? 'Saving…' : 'Save'}
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
