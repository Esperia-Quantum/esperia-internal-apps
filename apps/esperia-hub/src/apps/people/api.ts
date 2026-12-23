import { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  type Query,
  type QuerySnapshot,
} from 'firebase/firestore';
import { COLLECTIONS, type AuditLogEntry, type EmployeeProfileSummary } from '@esperia/shared';

import { db } from '@/lib/firebase';

interface LiveList<T> {
  items: T[];
  loading: boolean;
  error: Error | null;
}

const DISABLED: LiveList<never> = { items: [], loading: false, error: null };

/**
 * Subscribes only when `enabled`, so people without the permission never send a denied read.
 * Pass module-level `makeQuery` and `map` functions, or the listener restarts on every render.
 */
function useLiveList<T>(
  enabled: boolean,
  makeQuery: () => Query,
  map: (snap: QuerySnapshot) => T[],
): LiveList<T> {
  const [state, setState] = useState<LiveList<T>>({ items: [], loading: true, error: null });

  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(
      makeQuery(),
      (snap) => setState({ items: map(snap), loading: false, error: null }),
      (error) => setState({ items: [], loading: false, error }),
    );
  }, [enabled, makeQuery, map]);

  return enabled ? state : DISABLED;
}

const profilesQuery = () => collection(db, COLLECTIONS.employeeProfiles);
const mapProfiles = (snap: QuerySnapshot) =>
  snap.docs.map((d) => ({ ...(d.data() as Partial<EmployeeProfileSummary>), employeeId: d.id }));

/** Profile summaries; needs `hr:read`. */
export function useEmployeeProfiles(enabled: boolean) {
  return useLiveList(enabled, profilesQuery, mapProfiles);
}

const RECENT_ACTIVITY_LIMIT = 6;
const activityQuery = () =>
  query(collection(db, COLLECTIONS.auditLogs), orderBy('at', 'desc'), limit(RECENT_ACTIVITY_LIMIT));
const mapActivity = (snap: QuerySnapshot) =>
  snap.docs.map((d) => ({ ...(d.data() as AuditLogEntry), id: d.id }));

/** The latest audit log entries; needs `audit:read`. */
export function useRecentActivity(enabled: boolean) {
  return useLiveList(enabled, activityQuery, mapActivity);
}
