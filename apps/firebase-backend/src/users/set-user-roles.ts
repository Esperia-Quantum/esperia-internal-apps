import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions';
import {
  COLLECTIONS,
  hasPermission,
  isCompanyEmail,
  isRole,
  normalizeRoles,
  type SetUserRolesRequest,
  type SetUserRolesResponse,
} from '@esperia/shared';

import { auth, db } from '../admin.ts';
import { writeAuditLog } from '../audit.ts';

/**
 * Org admins only: replace a user's roles (custom claims + Firestore mirror + audit log).
 * Bumps `claimsUpdatedAt` so the user's open portal refreshes its token within seconds.
 */
export const setUserRoles = onCall<SetUserRolesRequest, Promise<SetUserRolesResponse>>(
  async (request) => {
    const caller = request.auth;
    if (!caller) throw new HttpsError('unauthenticated', 'Sign in first.');

    // Check the caller's *current* roles, not the token's copy: a token keeps its claims
    // for up to an hour, so a just-demoted org admin could otherwise still change roles.
    const callerRecord = await auth.getUser(caller.uid);
    const callerRoles = normalizeRoles(callerRecord.customClaims?.['roles']);
    if (
      callerRecord.disabled ||
      !callerRecord.emailVerified ||
      !isCompanyEmail(callerRecord.email) ||
      !hasPermission(callerRoles, 'users:manage-roles')
    ) {
      throw new HttpsError('permission-denied', 'Only org admins can change roles.');
    }

    const { uid, roles: requested } = request.data ?? {};
    if (typeof uid !== 'string' || !uid) {
      throw new HttpsError('invalid-argument', 'A target uid is required.');
    }
    if (!Array.isArray(requested)) {
      throw new HttpsError('invalid-argument', '`roles` must be an array.');
    }
    const unknown = requested.filter((r) => !isRole(r));
    if (unknown.length) {
      throw new HttpsError('invalid-argument', `Unknown role(s): ${unknown.join(', ')}`);
    }
    const roles = normalizeRoles(requested);

    const target = await auth.getUser(uid).catch(() => {
      throw new HttpsError('not-found', 'User not found.');
    });
    if (!isCompanyEmail(target.email)) {
      throw new HttpsError('failed-precondition', 'Roles can only be given to company accounts.');
    }

    const before = normalizeRoles(target.customClaims?.['roles']);
    if (before.includes('org-admin') && !roles.includes('org-admin')) {
      if (uid === caller.uid) {
        throw new HttpsError('failed-precondition', 'You cannot remove your own org-admin role.');
      }
      const admins = await db
        .collection(COLLECTIONS.users)
        .where('roles', 'array-contains', 'org-admin')
        .count()
        .get();
      if (admins.data().count <= 1) {
        throw new HttpsError('failed-precondition', 'You cannot remove the last org admin.');
      }
    }

    // Drop the legacy single `role` claim if present.
    const { role: _legacyRole, ...otherClaims } = target.customClaims ?? {};
    await auth.setCustomUserClaims(uid, { ...otherClaims, roles });

    const now = new Date().toISOString();
    await db
      .collection(COLLECTIONS.users)
      .doc(uid)
      .set({ roles, updatedAt: now, claimsUpdatedAt: now }, { merge: true });

    await writeAuditLog({
      action: 'roles.updated',
      actorUid: caller.uid,
      actorEmail: caller.token.email ?? '',
      targetUid: uid,
      targetEmail: target.email ?? '',
      before,
      after: roles,
      at: now,
    });

    logger.info('Roles updated', { uid, before, after: roles, by: caller.uid });
    return { uid, roles };
  },
);
