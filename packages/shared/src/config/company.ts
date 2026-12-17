/**
 * Only accounts on this Google Workspace domain can use Esperia apps.
 * KEEP IN SYNC with isCompanyUser() in apps/firebase-backend/firestore.rules and storage.rules.
 */
export const COMPANY_EMAIL_DOMAIN = 'esperiaquantum.com';

export function isCompanyEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.toLowerCase().endsWith(`@${COMPANY_EMAIL_DOMAIN}`);
}
