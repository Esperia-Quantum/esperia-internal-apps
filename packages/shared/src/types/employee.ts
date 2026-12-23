export const DEPARTMENTS = [
  'Leadership',
  'Engineering',
  'Design',
  'Operations',
  'Finance',
  'Human Resources',
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export type EmploymentStatus = 'active' | 'on-leave' | 'terminated';

export const EMPLOYMENT_TYPES = [
  'full-time',
  'part-time',
  'contract',
  'intern',
  'consultant',
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  intern: 'Intern',
  consultant: 'Consultant',
};

export const GENDERS = ['male', 'female', 'other', 'prefer-not-to-say'] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
  'prefer-not-to-say': 'Prefer not to say',
};

export const CURRENCIES = ['USD', 'INR'] as const;
export type Currency = (typeof CURRENCIES)[number];
/** Locale used to format each currency (INR uses lakh/crore grouping). */
export const CURRENCY_LOCALES: Record<Currency, string> = { USD: 'en-US', INR: 'en-IN' };

/** ISO 3166-1 alpha-2 country codes where Esperia Quantum employs people. */
export const COUNTRIES = {
  US: { name: 'United States', currency: 'USD' },
  IN: { name: 'India', currency: 'INR' },
} as const satisfies Record<string, { name: string; currency: Currency }>;
export type CountryCode = keyof typeof COUNTRIES;

/**
 * Document stored at `employees/{employeeId}`. Visible to every company user,
 * so it must not hold compensation or other restricted data.
 * Linked to the person's login account by `email`.
 */
export interface Employee {
  id: string;
  firstName: string;
  /** Optional: some people use a single name. */
  lastName?: string;
  email: string;
  department: Department;
  title: string;
  status: EmploymentStatus;
  employmentType?: EmploymentType;
  gender?: Gender;
  country: CountryCode;
  /** ISO date (YYYY-MM-DD). */
  joinedOn: string;
}

/** Document stored at `compensation/{employeeId}`. Restricted to `compensation:read`. */
export interface EmployeeCompensation {
  employeeId: string;
  /** Annual salary in whole currency units. */
  salary: number;
  currency: Currency;
  updatedAt: string;
}
