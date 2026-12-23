import type { Employee } from '../types/employee.ts';
import {
  PROFILE_RECORDS,
  PROFILE_STATUSES,
  type EmployeeProfileSummary,
  type ProfileRecord,
  type ProfileStatus,
} from '../types/profile.ts';
import { fullName } from './format.ts';

export interface Count {
  name: string;
  value: number;
}

export interface UpcomingDate {
  employeeId: string;
  name: string;
  /** Days from today; 0 is today. */
  inDays: number;
  /** Full years reached on that day (age or years of service). */
  years: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Parses an ISO date (YYYY-MM-DD) as a local calendar date. */
function parseIsoDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year!, month! - 1, day!);
}

/** Counts items per label, largest first. Items without a label are skipped. */
export function countBy<T>(items: readonly T[], label: (item: T) => string | undefined): Count[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const name = label(item);
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

/** People who started in the last `days` days, up to today (future start dates don't count). */
export function joinedWithin(employees: readonly Employee[], days: number, today = new Date()) {
  const end = startOfDay(today).getTime();
  const from = end - days * DAY_MS;
  return employees.filter((e) => {
    const joined = parseIsoDate(e.joinedOn).getTime();
    return joined >= from && joined <= end;
  }).length;
}

/**
 * One profile summary per employee. Someone without a stored summary counts as a draft with
 * nothing on record, and a stored summary missing fields gets the same defaults, so the figures
 * never leave people out or break on incomplete data.
 */
export function profilesForEmployees(
  employees: readonly Employee[],
  profiles: readonly Partial<EmployeeProfileSummary>[],
): EmployeeProfileSummary[] {
  const stored = new Map(profiles.map((p) => [p.employeeId, p]));
  return employees.map((e) => ({
    status: 'draft',
    completion: 0,
    missingRecords: [...PROFILE_RECORDS],
    pendingDocuments: 0,
    updatedAt: '',
    ...stored.get(e.id),
    employeeId: e.id,
  }));
}

/** The next yearly occurrence of `iso` on or after today, if it falls within `windowDays`. */
function nextOccurrence(iso: string, today: Date, windowDays: number) {
  const origin = parseIsoDate(iso);
  const start = startOfDay(today);
  let year = start.getFullYear();
  let next = new Date(year, origin.getMonth(), origin.getDate());
  if (next < start) next = new Date(++year, origin.getMonth(), origin.getDate());
  const inDays = Math.round((next.getTime() - start.getTime()) / DAY_MS);
  return inDays <= windowDays ? { inDays, years: year - origin.getFullYear() } : null;
}

function upcoming(
  people: readonly { employeeId: string; name: string; date?: string }[],
  today: Date,
  windowDays: number,
  minYears: number,
): UpcomingDate[] {
  const result: UpcomingDate[] = [];
  for (const person of people) {
    if (!person.date) continue;
    const next = nextOccurrence(person.date, today, windowDays);
    if (next && next.years >= minYears) {
      result.push({ employeeId: person.employeeId, name: person.name, ...next });
    }
  }
  return result.sort((a, b) => a.inDays - b.inDays);
}

export function upcomingBirthdays(
  employees: readonly Employee[],
  profiles: readonly EmployeeProfileSummary[],
  today = new Date(),
  windowDays = 30,
) {
  const birthdays = new Map(profiles.map((p) => [p.employeeId, p.dateOfBirth]));
  const people = employees.map((e) => ({
    employeeId: e.id,
    name: fullName(e),
    date: birthdays.get(e.id),
  }));
  return upcoming(people, today, windowDays, 0);
}

/** Work anniversaries (one year of service or more). */
export function upcomingAnniversaries(
  employees: readonly Employee[],
  today = new Date(),
  windowDays = 30,
) {
  const people = employees.map((e) => ({ employeeId: e.id, name: fullName(e), date: e.joinedOn }));
  return upcoming(people, today, windowDays, 1);
}

export function profileStatusCounts(profiles: readonly EmployeeProfileSummary[]) {
  const counts = Object.fromEntries(PROFILE_STATUSES.map((s) => [s, 0])) as Record<
    ProfileStatus,
    number
  >;
  for (const p of profiles) counts[p.status] += 1;
  return counts;
}

/** Rounded average completion; 0 when there are no profiles. */
export function averageCompletion(profiles: readonly EmployeeProfileSummary[]) {
  if (profiles.length === 0) return 0;
  return Math.round(profiles.reduce((sum, p) => sum + p.completion, 0) / profiles.length);
}

export function missingRecordCounts(profiles: readonly EmployeeProfileSummary[]) {
  const counts = Object.fromEntries(PROFILE_RECORDS.map((r) => [r, 0])) as Record<
    ProfileRecord,
    number
  >;
  for (const p of profiles) for (const record of p.missingRecords) counts[record] += 1;
  return counts;
}

export function pendingDocumentCount(profiles: readonly EmployeeProfileSummary[]) {
  return profiles.reduce((sum, p) => sum + p.pendingDocuments, 0);
}
