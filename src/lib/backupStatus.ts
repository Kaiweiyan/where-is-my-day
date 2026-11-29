// When the diary was last backed up, and the reminder snooze (spec: 時間軸 → 備份提醒條).
// Kept in localStorage: clearing browser data clears these too, which is the honest answer.

import { useSyncExternalStore } from 'react';
import { BACKUP_FORMAT } from '../data/backup';

const KEY_LAST = 'lastBackupAt';
const KEY_SNOOZE = 'backupReminderSnoozedUntil';
const KEY_FORMAT = 'lastBackupFormat';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const REMIND_AFTER_DAYS = 7;

export interface BackupStatus {
  lastBackupAt: number | null;
  snoozedUntil: number | null;
  /** format of that last backup; null (recorded before this existed) means 1 */
  lastBackupFormat?: number | null;
}

function readNum(key: string): number | null {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function writeNum(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // ignore: the status is a convenience
  }
}

let status: BackupStatus = load();
const listeners = new Set<() => void>();

function load(): BackupStatus {
  return {
    lastBackupAt: readNum(KEY_LAST),
    snoozedUntil: readNum(KEY_SNOOZE),
    lastBackupFormat: readNum(KEY_FORMAT),
  };
}

function set(next: BackupStatus) {
  status = next;
  listeners.forEach((l) => l());
}

export function recordBackup(now = Date.now()): void {
  writeNum(KEY_LAST, now);
  writeNum(KEY_FORMAT, BACKUP_FORMAT);
  set({ ...status, lastBackupAt: now, lastBackupFormat: BACKUP_FORMAT });
}

export function snoozeReminder(now = Date.now()): void {
  const until = now + DAY_MS;
  writeNum(KEY_SNOOZE, until);
  set({ ...status, snoozedUntil: until });
}

/** Re-read localStorage (tests clear it between runs). */
export function reloadBackupStatus(): void {
  set(load());
}

export function useBackupStatus(): BackupStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );
}

/** Whole days since the last backup (0 = within the last 24 hours). */
export function daysSince(at: number, now = Date.now()): number {
  return Math.max(0, Math.floor((now - at) / DAY_MS));
}

/** The last backup was made in an older format than the app writes now. */
export const isOldFormat = (s: BackupStatus, currentFormat = BACKUP_FORMAT) =>
  s.lastBackupAt !== null && (s.lastBackupFormat ?? 1) < currentFormat;

export function shouldRemind(
  status: BackupStatus,
  entryCount: number,
  now = Date.now(),
  currentFormat = BACKUP_FORMAT,
): boolean {
  const { lastBackupAt, snoozedUntil } = status;
  if (entryCount === 0) return false;
  if (snoozedUntil !== null && now < snoozedUntil) return false;
  if (lastBackupAt === null || isOldFormat(status, currentFormat)) return true;
  return daysSince(lastBackupAt, now) >= REMIND_AFTER_DAYS;
}
