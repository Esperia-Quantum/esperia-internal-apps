import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { COLLECTIONS, ROLE_LABELS, type AuditLogEntry, type Role } from '@esperia/shared';
import { EmptyState, FullPageSpinner } from '@esperia/shared-ux';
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

import { db } from '@/lib/firebase';

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function RoleChanges({ before, after }: { before: Role[]; after: Role[] }) {
  const added = after.filter((r) => !before.includes(r));
  const removed = before.filter((r) => !after.includes(r));
  if (!added.length && !removed.length)
    return <span className="text-muted-foreground">No change</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {added.map((r) => (
        <Badge key={`+${r}`} className="bg-green-600 text-white">
          + {ROLE_LABELS[r]}
        </Badge>
      ))}
      {removed.map((r) => (
        <Badge key={`-${r}`} variant="destructive">
          − {ROLE_LABELS[r]}
        </Badge>
      ))}
    </div>
  );
}

export function AuditLogTable() {
  const [entries, setEntries] = useState<(AuditLogEntry & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, COLLECTIONS.auditLogs), orderBy('at', 'desc'), limit(100));
    return onSnapshot(q, (snap) => {
      setEntries(snap.docs.map((d) => ({ ...(d.data() as AuditLogEntry), id: d.id })));
      setLoading(false);
    });
  }, []);

  if (loading) return <FullPageSpinner />;
  if (entries.length === 0) return <EmptyState title="No audit entries yet" />;

  return (
    <Card className="py-2">
      <CardContent className="px-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>By</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Change</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-muted-foreground">
                  {DATE_FORMAT.format(new Date(e.at))}
                </TableCell>
                <TableCell>{e.actorEmail}</TableCell>
                <TableCell>{e.targetEmail}</TableCell>
                <TableCell>
                  {e.action === 'user.disabled' ? (
                    <Badge variant="destructive">Account disabled (not a company account)</Badge>
                  ) : (
                    <RoleChanges before={e.before} after={e.after} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
