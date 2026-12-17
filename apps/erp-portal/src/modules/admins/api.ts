import { httpsCallable } from 'firebase/functions';
import type { SetUserRolesRequest, SetUserRolesResponse } from '@esperia/shared';

import { functions } from '@/lib/firebase';

export const setUserRoles = httpsCallable<SetUserRolesRequest, SetUserRolesResponse>(
  functions,
  'setUserRoles',
);
