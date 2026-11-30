// Every backup / restore action, reporting through one dialog (spec: 備份回饋視窗).

import { useCallback, useRef, useState } from 'react';
import { exportBackup, importBackup, InvalidBackupError, NewerBackupError } from '../data/backup';
import { db } from '../data/db';
import {
  backupFileName,
  downloadDriveBackup,
  DriveError,
  listDriveBackups,
  uploadDriveBackup,
  type DriveBackup,
} from '../data/drive';
import { t } from '../strings';
import { isLive } from '../data/entries';
import { recordBackup } from './backupStatus';
import { todayISO } from './dates';
import { downloadFile } from './download';
import { formatBytes, formatDateTime, formatTime } from './format';
import { isIOS } from './platform';
import { clearAccessToken, getAccessToken, SignInCancelledError } from './googleAuth';

export type DialogState =
  | null
  | { kind: 'progress'; title: string; step: string; percent?: number; onCancel?: () => void }
  | { kind: 'confirm'; title: string; lines: string[]; onConfirm: () => void }
  | { kind: 'success'; title: string; lines: string[]; viewJournal?: boolean }
  | { kind: 'info'; title: string; lines: string[] }
  /** something is prepared and waits for the user's tap (e.g. the iOS share sheet needs one) */
  | { kind: 'ready'; title: string; lines: string[]; actionLabel: string; onAction: () => void }
  | { kind: 'error'; title: string; message: string; retry?: () => void; reload?: boolean };

function errorMessage(e: unknown): string {
  if (e instanceof SignInCancelledError) return t.driveCancelled;
  if (e instanceof DriveError) {
    if (e.status === 401) clearAccessToken();
    return t.driveFailed;
  }
  if (e instanceof InvalidBackupError) return t.importInvalid;
  if (e instanceof NewerBackupError) return t.importNewer;
  console.error(e);
  return t.somethingWrong;
}

async function backupSummary(bytes: number): Promise<string> {
  const entries = await db.entries.filter(isLive).toArray();
  const photos = entries.reduce((n, e) => n + e.photoIds.length, 0);
  return t.backupSummary(entries.length, photos, formatBytes(bytes));
}

const percent = (fraction: number) => Math.round(fraction * 100);

export function useBackupFlow({ onRestored }: { onRestored?: () => void } = {}) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const [driveBackups, setDriveBackups] = useState<DriveBackup[] | null>(null);
  // Each action gets a number; a cancelled or replaced action stops reporting.
  const current = useRef(0);

  const close = useCallback(() => setDialog(null), []);

  /** Runs `work`, turning any failure into an error dialog with "Try again". */
  const run = useCallback(
    async (
      failedTitle: string,
      retry: () => void,
      work: (show: (d: DialogState) => void, alive: () => boolean) => Promise<void>,
    ) => {
      const id = ++current.current;
      const alive = () => current.current === id;
      const show = (d: DialogState) => {
        if (alive()) setDialog(d);
      };
      try {
        await work(show, alive);
      } catch (e) {
        const newer = e instanceof NewerBackupError;
        show({
          kind: 'error',
          title: failedTitle,
          message: errorMessage(e),
          // retrying the same file can't help in either case
          retry: newer || e instanceof InvalidBackupError ? undefined : retry,
          reload: newer,
        });
      }
    },
    [],
  );

  /** Sign-in step: shown with Cancel. Call first so the popup keeps the click's user gesture. */
  const signIn = useCallback((title: string, show: (d: DialogState) => void) => {
    const token = getAccessToken();
    show({
      kind: 'progress',
      title,
      step: t.signingIn,
      onCancel: () => {
        current.current++;
        setDialog(null);
      },
    });
    return token;
  }, []);

  const succeed = (show: (d: DialogState) => void, d: DialogState) => {
    navigator.vibrate?.(40);
    show(d);
  };

  const downloadToFile = useCallback(
    function downloadToFile() {
      return run(t.backupFailedTitle, downloadToFile, async (show) => {
        show({ kind: 'progress', title: t.backingUpTitle, step: t.preparingBackup });
        const zip = await exportBackup();
        const name = `where-is-my-day-${todayISO()}.zip`;
        const summary = await backupSummary(zip.size);
        const file = new File([zip], name, { type: 'application/zip' });

        // iPhone / iPad: downloads are unreliable in a home-screen app, so save through the share
        // sheet. It needs a fresh tap, hence the "ready" step (spec: 設定 → Backup).
        if (isIOS() && navigator.canShare?.({ files: [file] })) {
          const save = () =>
            run(t.backupFailedTitle, downloadToFile, async (showSaved) => {
              try {
                await navigator.share({ files: [file] });
              } catch (e) {
                if (e instanceof DOMException && e.name === 'AbortError') return; // stay ready
                throw e;
              }
              recordBackup();
              succeed(showSaved, { kind: 'success', title: t.fileSavedTitle, lines: [summary] });
            });
          show({
            kind: 'ready',
            title: t.backupReadyTitle,
            lines: [summary, t.backupReadyBody],
            actionLabel: t.saveToFiles,
            onAction: save,
          });
          return;
        }

        downloadFile(zip, name);
        recordBackup();
        succeed(show, {
          kind: 'success',
          title: t.fileDoneTitle,
          lines: [summary, t.savedAs(name)],
        });
      });
    },
    [run],
  );

  const restoreFrom = useCallback(
    async (data: ArrayBuffer, show: (d: DialogState) => void) => {
      show({ kind: 'progress', title: t.restoringTitle, step: t.restoringStep });
      const r = await importBackup(data);
      const lines = [t.restoreSummary(r.added, r.updated, r.skipped)];
      if (r.trimmedPhotos) lines.push(t.importTrimmedPhotos);
      succeed(show, { kind: 'success', title: t.restoreDoneTitle, lines, viewJournal: true });
      onRestored?.();
    },
    [onRestored],
  );

  const restoreFile = useCallback(
    function restoreFile(file: Blob): Promise<void> {
      return run(
        t.restoreFailedTitle,
        () => restoreFile(file),
        async (show) => restoreFrom(await file.arrayBuffer(), show),
      );
    },
    [run, restoreFrom],
  );

  const backupToDrive = useCallback(
    function backupToDrive() {
      setDriveBackups(null);
      return run(t.backupFailedTitle, backupToDrive, async (show, alive) => {
        const token = await signIn(t.backingUpTitle, show);
        if (!alive()) return;
        const progress = (step: string, p?: number) =>
          show({ kind: 'progress', title: t.backingUpTitle, step, percent: p });
        progress(t.preparingBackup);
        const zip = await exportBackup();
        progress(t.uploadingPercent(0), 0);
        await uploadDriveBackup(token, zip, backupFileName(), (f) =>
          f < 1 ? progress(t.uploadingPercent(percent(f)), percent(f)) : progress(t.finishing),
        );
        recordBackup();
        succeed(show, {
          kind: 'success',
          title: t.driveDoneTitle,
          lines: [await backupSummary(zip.size), t.todayAt(formatTime(new Date()))],
        });
      });
    },
    [run, signIn],
  );

  const listDrive = useCallback(
    function listDrive() {
      return run(t.restoreFailedTitle, listDrive, async (show, alive) => {
        const token = await signIn(t.driveTitle, show);
        if (!alive()) return;
        show({ kind: 'progress', title: t.driveTitle, step: t.loadingBackups });
        const list = await listDriveBackups(token);
        if (!alive()) return;
        setDriveBackups(list);
        show(list.length ? null : { kind: 'info', title: t.noBackupsTitle, lines: [t.driveEmpty] });
      });
    },
    [run, signIn],
  );

  const restoreDrive = useCallback(
    function restoreDrive(b: DriveBackup): Promise<void> {
      return run(
        t.restoreFailedTitle,
        () => restoreDrive(b),
        async (show, alive) => {
          const token = await signIn(t.restoringTitle, show);
          if (!alive()) return;
          const progress = (p: number) =>
            show({
              kind: 'progress',
              title: t.restoringTitle,
              step: t.downloadingPercent(p),
              percent: p,
            });
          progress(0);
          const data = await downloadDriveBackup(token, b.id, b.size, (f) => progress(percent(f)));
          await restoreFrom(data, show);
        },
      );
    },
    [run, signIn, restoreFrom],
  );

  const askRestoreDrive = useCallback(
    (b: DriveBackup) =>
      setDialog({
        kind: 'confirm',
        title: t.confirmRestoreTitle,
        lines: [
          t.confirmRestoreBody(formatDateTime(new Date(b.createdTime)), formatBytes(b.size)),
          t.mergeNote,
        ],
        onConfirm: () => restoreDrive(b),
      }),
    [restoreDrive],
  );

  return {
    dialog,
    close,
    busy: dialog?.kind === 'progress',
    driveBackups,
    downloadToFile,
    restoreFile,
    backupToDrive,
    listDrive,
    askRestoreDrive,
  };
}
