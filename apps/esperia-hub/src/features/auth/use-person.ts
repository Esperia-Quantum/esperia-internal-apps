import { EMPLOYEE_ROLE_LABEL, ROLE_LABELS } from '@esperia/shared';

import { useAuth } from './auth-context';

/** How the signed-in person is named in headers and greetings. */
export function usePerson() {
  const { user, roles } = useAuth();
  const name = user?.displayName || user?.email?.split('@')[0] || 'there';
  const roleLabel = roles.length
    ? roles.map((r) => ROLE_LABELS[r]).join(', ')
    : EMPLOYEE_ROLE_LABEL;
  return {
    name,
    firstName: name.split(' ')[0]!,
    roleLabel,
    photoUrl: user?.photoURL ?? null,
  };
}
