// Entry dates are local calendar days stored as 'YYYY-MM-DD'.

import { type Lang, lang } from './language';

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

const ZH_WEEKDAYS = '日一二三四五六';

/** Date texts in one language; `dateTexts('zh')` gives '2026年11月', '週五' and so on. */
export function dateTexts(language: Lang) {
  if (language === 'zh') {
    // built by hand so every browser shows the same thing
    const parts = (iso: string) => {
      const d = parseISODate(iso);
      return {
        y: d.getFullYear(),
        m: d.getMonth() + 1,
        d: d.getDate(),
        w: ZH_WEEKDAYS[d.getDay()],
      };
    };
    return {
      month: (iso: string) => {
        const p = parts(iso);
        return `${p.y}年${p.m}月`;
      },
      weekday: (iso: string) => `週${parts(iso).w}`,
      fullDate: (iso: string) => {
        const p = parts(iso);
        return `${p.y}年${p.m}月${p.d}日 星期${p.w}`;
      },
      shortDate: (iso: string) => {
        const p = parts(iso);
        return `${p.m}月${p.d}日 週${p.w}`;
      },
      weekdayHeads: [...ZH_WEEKDAYS],
    };
  }
  const fmt = (o: Intl.DateTimeFormatOptions) => {
    const f = new Intl.DateTimeFormat('en-US', o);
    return (iso: string) => f.format(parseISODate(iso));
  };
  return {
    month: fmt({ month: 'long', year: 'numeric' }),
    weekday: fmt({ weekday: 'short' }),
    fullDate: fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    shortDate: fmt({ weekday: 'short', month: 'short', day: 'numeric' }),
    weekdayHeads: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  };
}

const texts = dateTexts(lang);

/** 'November 2026' / '2026年11月' */
export const formatMonth = texts.month;
/** Always 'November 2026': the journal's month headings and the calendar's title stay English. */
export const formatMonthEnglish = dateTexts('en').month;
/** 'Fri' / '週五' */
export const formatWeekday = texts.weekday;
/** 'Friday, November 27, 2026' / '2026年11月27日 星期五' */
export const formatFullDate = texts.fullDate;
/** 'Fri, Nov 27' / '11月27日 週五' */
export const formatShortDate = texts.shortDate;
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

/** Calendar column heads from Sunday: 'Sun'… / '日'… */
export const WEEKDAY_SHORT = texts.weekdayHeads;

/** '2026-11-30' + 1 → '2026-12-01' */
export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}
