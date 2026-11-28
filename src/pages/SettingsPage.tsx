import { CloudDownload, CloudUpload, Download, TriangleAlert, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ThemePicker } from '../components/ThemePicker';
import { exportBackup, importBackup, InvalidBackupError } from '../data/backup';
import {
  backupFileName,
  downloadDriveBackup,
  DriveError,
  listDriveBackups,
  uploadDriveBackup,
  type DriveBackup,
} from '../data/drive';
import { daysSince, recordBackup, useBackupStatus } from '../lib/backupStatus';
import {
  clearAccessToken,
  driveBackupAvailable,
  getAccessToken,
  loadGoogleSignIn,
  SignInCancelledError,
} from '../lib/googleAuth';
import { promptInstall, useCanInstall } from '../lib/install';
import { useDownloadBackup } from '../lib/useDownloadBackup';
import { t } from '../strings';

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

const driveTimeFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

async function estimateUsage(): Promise<number | null> {
  try {
    return (await navigator.storage?.estimate?.())?.usage ?? null;
  } catch {
    return null;
  }
}

type Busy = 'restore' | 'drive-backup' | 'drive-list' | null;
type Message = { text: string; error?: boolean };

function driveErrorMessage(e: unknown): Message {
  if (e instanceof SignInCancelledError) return { text: t.driveCancelled, error: true };
  if (e instanceof DriveError && e.status === 401) clearAccessToken();
  if (!(e instanceof DriveError)) console.error(e);
  return { text: t.driveFailed, error: true };
}

export function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busyState, setBusy] = useState<Busy>(null);
  const backup = useDownloadBackup();
  const { lastBackupAt } = useBackupStatus();
  const busy = busyState !== null || backup.busy;
  const [message, setMessage] = useState<Message | null>(null);
  const [driveBackups, setDriveBackups] = useState<DriveBackup[] | null>(null);
  const [usage, setUsage] = useState<number | null | undefined>(undefined);
  const canInstall = useCanInstall();
  const showDrive = driveBackupAvailable();

  const [usageCheck, setUsageCheck] = useState(0);

  useEffect(() => {
    let alive = true;
    estimateUsage().then((u) => {
      if (alive) setUsage(u);
    });
    return () => {
      alive = false;
    };
  }, [usageCheck]);

  // Load Google's script ahead of time so a click can open the sign-in popup immediately.
  useEffect(() => {
    if (showDrive && navigator.onLine) loadGoogleSignIn().catch(() => {});
  }, [showDrive]);

  const onDownload = () => {
    setMessage(null);
    backup.run();
  };

  /** Restores from any source; shows the same result message for file and Drive. */
  const restore = async (load: () => Promise<ArrayBuffer>) => {
    setBusy('restore');
    setMessage(null);
    try {
      let data: ArrayBuffer;
      try {
        data = await load();
      } catch (e) {
        setMessage(driveErrorMessage(e));
        return;
      }
      const r = await importBackup(data);
      const text = t.importResult(r.added, r.updated, r.skipped);
      setMessage({ text: r.trimmedPhotos ? `${text} ${t.importTrimmedPhotos}` : text });
      setUsageCheck((n) => n + 1);
    } catch (e) {
      if (!(e instanceof InvalidBackupError)) console.error(e);
      setMessage({ text: t.importInvalid, error: true });
    } finally {
      setBusy(null);
    }
  };

  const onDriveBackup = async () => {
    setMessage(null);
    setDriveBackups(null);
    setBusy('drive-backup');
    try {
      const token = await getAccessToken(); // first: the popup needs the click's user gesture
      await uploadDriveBackup(token, await exportBackup(), backupFileName());
      recordBackup();
      setMessage({ text: t.driveBackedUp });
    } catch (e) {
      setMessage(driveErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const onDriveList = async () => {
    setMessage(null);
    setBusy('drive-list');
    try {
      const list = await listDriveBackups(await getAccessToken());
      setDriveBackups(list);
      if (list.length === 0) setMessage({ text: t.driveEmpty });
    } catch (e) {
      setDriveBackups(null);
      setMessage(driveErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">{t.settings}</h1>
      </header>

      <section className="card settings-section" aria-labelledby="theme-title">
        <h2 id="theme-title">{t.theme}</h2>
        <ThemePicker />
      </section>

      <section className="card settings-section" aria-labelledby="backup-title">
        <h2 id="backup-title">{t.backup}</h2>
        <p className="warning-box">
          <TriangleAlert size={20} aria-hidden="true" />
          <span>{t.backupWarning}</span>
        </p>
        <p className="settings-note">
          {lastBackupAt === null
            ? t.neverBackedUp
            : t.lastBackup(t.daysAgo(daysSince(lastBackupAt)))}
        </p>
        <div className="settings-actions">
          <button type="button" className="btn btn-primary" onClick={onDownload} disabled={busy}>
            <Download size={18} aria-hidden="true" />
            {backup.busy ? t.preparingBackup : t.downloadBackup}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
          >
            <Upload size={18} aria-hidden="true" />
            {busyState === 'restore' ? t.restoring : t.restoreFromFile}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".zip,application/zip"
            hidden
            aria-label={t.restoreFromFile}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) restore(() => file.arrayBuffer());
            }}
          />
        </div>
        {showDrive && (
          <div className="settings-actions">
            <button type="button" className="btn" onClick={onDriveBackup} disabled={busy}>
              <CloudUpload size={18} aria-hidden="true" />
              {busyState === 'drive-backup' ? t.uploadingToDrive : t.backUpToDrive}
            </button>
            <button type="button" className="btn" onClick={onDriveList} disabled={busy}>
              <CloudDownload size={18} aria-hidden="true" />
              {busyState === 'drive-list' ? t.loadingDriveBackups : t.restoreFromDrive}
            </button>
          </div>
        )}
        {driveBackups && driveBackups.length > 0 && (
          <section className="drive-list" aria-labelledby="drive-list-title">
            <h3 id="drive-list-title">{t.driveBackupsTitle}</h3>
            {driveBackups.map((b) => {
              const when = driveTimeFmt.format(new Date(b.createdTime));
              return (
                <button
                  key={b.id}
                  type="button"
                  className="drive-item"
                  aria-label={t.restoreDriveBackup(when)}
                  disabled={busy}
                  onClick={() =>
                    restore(async () => downloadDriveBackup(await getAccessToken(), b.id))
                  }
                >
                  <span>{when}</span>
                  <span className="drive-size">{formatBytes(b.size)}</span>
                </button>
              );
            })}
          </section>
        )}
        {message && (
          <p className={message.error ? 'field-error' : 'settings-result'} role="status">
            {message.text}
          </p>
        )}
      </section>

      <section className="card settings-section" aria-labelledby="storage-title">
        <h2 id="storage-title">{t.storage}</h2>
        <p className="settings-note">
          {usage === undefined
            ? '…'
            : usage === null
              ? t.storageUnknown
              : t.storageUsed(formatBytes(usage))}
        </p>
      </section>

      <section className="card settings-section" aria-labelledby="app-title">
        <h2 id="app-title">{t.app}</h2>
        {canInstall && (
          <div className="settings-actions">
            <button type="button" className="btn btn-primary" onClick={() => promptInstall()}>
              {t.installApp}
            </button>
          </div>
        )}
        <p className="settings-note">{t.version(__APP_VERSION__)}</p>
      </section>
    </>
  );
}
