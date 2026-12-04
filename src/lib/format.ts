import { lang } from './language';

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

const locale = lang === 'zh' ? 'zh-TW' : 'en-US';
const timeFmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
const dateTimeFmt = new Intl.DateTimeFormat(locale, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** '3:30 PM' / '下午3:30' */
export const formatTime = (d: Date) => timeFmt.format(d);
/** 'Nov 29, 2026, 3:30 PM' / '2026年11月29日 下午3:30' */
export const formatDateTime = (d: Date) => dateTimeFmt.format(d);
