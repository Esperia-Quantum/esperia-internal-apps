import * as functionsV1 from 'firebase-functions/v1';
import { logger } from 'firebase-functions';
import { COLLECTIONS, isCompanyEmail, normalizeRoles, type UserProfile } from '@esperia/shared';

import { auth, db } from '../admin.ts';
import { writeAuditLog } from '../audit.ts';

/**
 * Runs when a Firebase Auth account is created (first Google sign-in).
 * - Non-company or unverified emails: the account is disabled (rules deny them anyway).
 *   Backstop only: beforeUserCreatedCheck rejects these before the account exists. This branch
 *   runs for accounts that skip it (Admin SDK, console, or the blocking function not deployed).
 * - Company users: gets `roles: []` (baseline directory access) and a `users/{uid}` profile.
 * Uses the v1 trigger because v2 has no non-blocking "user created" event.
 */
export const onUserCreated = functionsV1.auth.user().onCreate(async (event) => {
  // The event is a snapshot from creation time. Re-read the account so roles assigned
  // in the meantime (by an org admin or the seed script) are not overwritten.
  const user = await auth.getUser(event.uid);
  const now = new Date().toISOString();

  if (!user.emailVerified || !isCompanyEmail(user.email)) {
    await auth.updateUser(user.uid, { disabled: true });
    await writeAuditLog({
      action: 'user.disabled',
      actorUid: 'system',
      actorEmail: 'system',
      targetUid: user.uid,
      targetEmail: user.email ?? '',
      before: [],
      after: [],
      at: now,
    });
    logger.warn('Disabled non-company account', { uid: user.uid, email: user.email });
    return;
  }

  const hasRolesClaim = Array.isArray(user.customClaims?.['roles']);
  const roles = normalizeRoles(user.customClaims?.['roles']);
  if (!hasRolesClaim) {
    await auth.setCustomUserClaims(user.uid, { ...user.customClaims, roles });
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? user.email?.split('@')[0] ?? 'New user',
    roles,
    createdAt: now,
    updatedAt: now,
    claimsUpdatedAt: now,
  };

  try {
    // create() fails if the doc already exists (e.g. written by the seed script).
    await db.collection(COLLECTIONS.users).doc(user.uid).create(profile);
    logger.info('Created user profile', { uid: user.uid, roles });
  } catch (error) {
    logger.debug('User profile already exists, skipping', { uid: user.uid, error });
  }
});
