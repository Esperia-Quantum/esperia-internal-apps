import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { COLLECTIONS, fullName, type Employee } from '@esperia/shared';

import { db } from './firebase';

/** Live list of employees from Firestore, sorted by name. */
export function useEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Sorted here, not with Firestore orderBy: orderBy drops documents that lack the
    // field, and lastName is optional (many people use a single name).
    return onSnapshot(
      collection(db, COLLECTIONS.employees),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Employee), id: d.id }));
        list.sort((a, b) =>
          fullName(a).localeCompare(fullName(b), undefined, { sensitivity: 'base' }),
        );
        setEmployees(list);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );
  }, []);

  return { employees, loading, error };
}
