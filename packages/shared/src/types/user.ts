import type { Role } from './roles.ts';

/** Document stored at `users/{uid}`. Written only by Cloud Functions. */
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  roles: Role[];
  disabled?: boolean;
  createdAt: string;
  updatedAt: string;
  /** Bumped whenever custom claims change; clients refresh their ID token when it changes. */
  claimsUpdatedAt: string;
}

/** Payload for the `setUserRoles` callable function. Replaces the user's whole role set. */
export interface SetUserRolesRequest {
  uid: string;
  roles: Role[];
}

export interface SetUserRolesResponse {
  uid: string;
  roles: Role[];
}

/** Document stored at `auditLogs/{id}`. Written only by Cloud Functions. */
export interface AuditLogEntry {
  action: 'roles.updated' | 'user.disabled';
  actorUid: string;
  actorEmail: string;
  targetUid: string;
  targetEmail: string;
  before: Role[];
  after: Role[];
  at: string;
}
