// Entry dates are local calendar days stored as 'YYYY-MM-DD'.

export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function isISODate(s: string | null | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISODate(parseISODate(s)) === s;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const weekdayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const fullFmt = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

/** 'November 2026' */
export const formatMonth = (iso: string) => monthFmt.format(parseISODate(iso));
/** 'Fri' */
export const formatWeekday = (iso: string) => weekdayFmt.format(parseISODate(iso));
/** 'Friday, November 27, 2026' */
export const formatFullDate = (iso: string) => fullFmt.format(parseISODate(iso));
/** 27 */
export const dayOfMonth = (iso: string) => parseISODate(iso).getDate();
