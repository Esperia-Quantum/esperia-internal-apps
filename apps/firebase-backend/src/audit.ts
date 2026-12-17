import { COLLECTIONS, type AuditLogEntry } from '@esperia/shared';

import { db } from './admin.ts';

/** Append an entry to `auditLogs`. Only Cloud Functions write here (rules deny clients). */
export async function writeAuditLog(entry: AuditLogEntry): Promise<void> {
  await db.collection(COLLECTIONS.auditLogs).add(entry);
}
