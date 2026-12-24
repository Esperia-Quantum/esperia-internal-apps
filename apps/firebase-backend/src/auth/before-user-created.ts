import { logger } from 'firebase-functions';
import { beforeUserCreated, HttpsError } from 'firebase-functions/v2/identity';
import { COMPANY_EMAIL_DOMAIN, isCompanyEmail } from '@esperia/shared';

/**
 * Blocking function: runs before Firebase Auth writes a new account. Throwing here means the
 * account is never created, so non-company or unverified Google accounts leave no Auth record.
 * Needs the project upgraded to Firebase Authentication with Identity Platform (see README).
 * Does not run for accounts created with the Admin SDK or in the console; onUserCreated
 * disables those as a backstop.
 */
export const beforeUserCreatedCheck = beforeUserCreated((event) => {
  const user = event.data;
  const email = user?.email ?? '';

  let reason: string | null = null;
  if (!isCompanyEmail(email)) reason = 'not-company-email';
  else if (!user?.emailVerified) reason = 'email-not-verified';
  if (!reason) return;

  logger.warn('Rejected non-company sign-up', { email, reason });
  throw new HttpsError('permission-denied', `Only @${COMPANY_EMAIL_DOMAIN} accounts can sign in.`);
});
