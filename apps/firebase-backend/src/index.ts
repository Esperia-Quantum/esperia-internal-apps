import { setGlobalOptions } from 'firebase-functions/v2';
import { FUNCTIONS_REGION } from '@esperia/shared';

setGlobalOptions({ region: FUNCTIONS_REGION, maxInstances: 10 });

export { onUserCreated } from './auth/on-user-created.ts';
export { setUserRoles } from './users/set-user-roles.ts';
export { health } from './health.ts';
