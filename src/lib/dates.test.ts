import { describe, expect, it } from 'vitest';
import {
  dateTexts,
  dayOfMonth,
  formatFullDate,
  formatMonth,
  formatWeekday,
  isISODate,
  toISODate,
} from './dates';

describe('dates', () => {
  it('formats local dates in English', () => {
    expect(formatMonth('2026-11-27')).toBe('November 2026');
    expect(formatWeekday('2026-11-27')).toBe('Fri');
    expect(formatFullDate('2026-11-27')).toBe('Friday, November 27, 2026');
    expect(dayOfMonth('2026-11-07')).toBe(7);
  });

  it('formats dates in Chinese', () => {
    const zh = dateTexts('zh');
    expect(zh.month('2026-11-27')).toBe('2026年11月');
    expect(zh.weekday('2026-11-29')).toBe('週日');
    expect(zh.fullDate('2026-11-27')).toBe('2026年11月27日 星期五');
    expect(zh.shortDate('2026-01-05')).toBe('1月5日 週一');
    expect(zh.weekdayHeads).toEqual(['日', '一', '二', '三', '四', '五', '六']);
  });

  it('uses the local calendar day, not UTC', () => {
    expect(toISODate(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
    expect(toISODate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });

  it('validates ISO dates', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('2026-2-3')).toBe(false);
    expect(isISODate(null)).toBe(false);
  });
});
