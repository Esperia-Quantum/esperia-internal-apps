/** Where an employee's profile stands in HR's review. */
export const PROFILE_STATUSES = ['verified', 'submitted', 'changes-requested', 'draft'] as const;
export type ProfileStatus = (typeof PROFILE_STATUSES)[number];
export const PROFILE_STATUS_LABELS: Record<ProfileStatus, string> = {
  verified: 'Verified',
  submitted: 'Submitted',
  'changes-requested': 'Changes requested',
  draft: 'Draft',
};

/** Profile records HR needs from every active employee. */
export const PROFILE_RECORDS = ['aadhaar', 'pan', 'bank', 'emergency-contact', 'nominee'] as const;
export type ProfileRecord = (typeof PROFILE_RECORDS)[number];
export const MISSING_RECORD_LABELS: Record<ProfileRecord, string> = {
  aadhaar: 'No Aadhaar on record',
  pan: 'No PAN on record',
  bank: 'No bank details',
  'emergency-contact': 'No emergency contact',
  nominee: 'No nominee',
};

/**
 * Document stored at `employeeProfiles/{employeeId}`. Restricted to `hr:read`, because a date of
 * birth and which records are missing are personal. It holds only the summary the People dashboard
 * needs; the profile sections themselves (IDs, bank details) are not migrated yet.
 */
export interface EmployeeProfileSummary {
  employeeId: string;
  status: ProfileStatus;
  /** Percentage of the profile filled in, 0 to 100. */
  completion: number;
  /** ISO date (YYYY-MM-DD). */
  dateOfBirth?: string;
  missingRecords: ProfileRecord[];
  /** Uploaded documents HR has not reviewed yet. */
  pendingDocuments: number;
  updatedAt: string;
}
