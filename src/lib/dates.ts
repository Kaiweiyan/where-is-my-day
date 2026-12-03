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
const shortFmt = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
/** 'Fri, Nov 27' */
export const formatShortDate = (iso: string) => shortFmt.format(parseISODate(iso));
/** 27 */
export const dayOfMonth = (iso: string) => parseISODate(iso).getDate();

// Months are 'YYYY-MM'.

export const monthOf = (iso: string) => iso.slice(0, 7);

export function isISOMonth(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}$/.test(s) && isISODate(`${s}-01`);
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return monthOf(toISODate(new Date(y, m - 1 + n, 1)));
}

/** Calendar cells for a month, weeks starting on Sunday; null pads the first and last week. */
export function monthGrid(month: string): (string | null)[] {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = Array(first.getDay()).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toISODate(new Date(y, m - 1, d)));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** '2026-11-30' + 1 → '2026-12-01' */
export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}
