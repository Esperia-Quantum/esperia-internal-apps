import { FirebaseError } from 'firebase/app';
import { COMPANY_EMAIL_DOMAIN } from '@esperia/shared';

export const NOT_COMPANY = `Please sign in with your @${COMPANY_EMAIL_DOMAIN} Google account.`;
export const NOT_VERIFIED = `This account's email address is not verified. ${NOT_COMPANY}`;

const CANCELLED = 'Sign-in was cancelled.';
const FALLBACK = 'Sign-in failed. Please try again.';

const MESSAGES: Record<string, string> = {
  'auth/user-disabled': `This account is disabled. ${NOT_COMPANY}`,
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/operation-not-allowed': 'Google sign-in is not turned on. Ask an admin.',
  'auth/network-request-failed': 'Could not reach the server. Check your connection and try again.',
  'auth/popup-closed-by-user': CANCELLED,
  'auth/cancelled-popup-request': CANCELLED,
  'auth/popup-blocked':
    'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.',
};

/** A sentence a person can act on, for any error thrown by a Firebase sign-in call. */
export function describeAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    // The beforeUserCreatedCheck blocking function rejected a non-company account. The SDK
    // reports it as internal-error, with the function's error payload as the message.
    if (error.code === 'auth/internal-error' && error.message.includes('PERMISSION_DENIED')) {
      return NOT_COMPANY;
    }
    return MESSAGES[error.code] ?? FALLBACK;
  }
  return FALLBACK;
}
