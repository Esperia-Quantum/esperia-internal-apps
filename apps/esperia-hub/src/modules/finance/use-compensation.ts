import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { COLLECTIONS, type EmployeeCompensation } from '@esperia/shared';

import { db } from '@/lib/firebase';

/** Live compensation records. Requires `compensation:read` (ceo, hr, accountant). */
export function useCompensation() {
  const [records, setRecords] = useState<EmployeeCompensation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    return onSnapshot(
      collection(db, COLLECTIONS.compensation),
      (snap) => {
        setRecords(snap.docs.map((d) => d.data() as EmployeeCompensation));
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );
  }, []);

  return { records, loading, error };
}
