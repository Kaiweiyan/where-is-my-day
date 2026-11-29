import { describe, expect, it } from 'vitest';
import { DAY_MS, daysSince, shouldRemind } from './backupStatus';

const now = Date.UTC(2026, 10, 29, 12);

describe('shouldRemind', () => {
  it('stays quiet with no entries', () => {
    expect(shouldRemind({ lastBackupAt: null, snoozedUntil: null }, 0, now)).toBe(false);
  });
  it('reminds when never backed up', () => {
    expect(shouldRemind({ lastBackupAt: null, snoozedUntil: null }, 1, now)).toBe(true);
  });
  it('reminds after 7 full days, not before', () => {
    const at = (days: number) => ({ lastBackupAt: now - days * DAY_MS, snoozedUntil: null });
    expect(shouldRemind(at(6.9), 1, now)).toBe(false);
    expect(shouldRemind(at(7), 1, now)).toBe(true);
  });
  it('respects a snooze until it runs out', () => {
    const s = { lastBackupAt: null, snoozedUntil: now + 1000 };
    expect(shouldRemind(s, 1, now)).toBe(false);
    expect(shouldRemind(s, 1, now + 1000)).toBe(true);
  });
  it('reminds when the last backup used an older format, however recent', () => {
    const s = { lastBackupAt: now, snoozedUntil: null, lastBackupFormat: 1 };
    expect(shouldRemind(s, 1, now, 1)).toBe(false);
    expect(shouldRemind(s, 1, now, 2)).toBe(true);
    // recorded before formats were tracked counts as format 1
    expect(shouldRemind({ lastBackupAt: now, snoozedUntil: null }, 1, now, 2)).toBe(true);
  });

  it('counts whole days', () => {
    expect(daysSince(now - DAY_MS + 1, now)).toBe(0);
    expect(daysSince(now - 3 * DAY_MS, now)).toBe(3);
  });
});
