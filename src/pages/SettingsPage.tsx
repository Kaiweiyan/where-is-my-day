import { useLiveQuery } from 'dexie-react-hooks';
import { CloudDownload, CloudUpload, Download, Trash2, TriangleAlert, Upload } from 'lucide-react';
import { Link } from 'react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackupDialog } from '../components/BackupDialog';
import { ThemePicker } from '../components/ThemePicker';
import { listTrash } from '../data/entries';
import { daysSince, useBackupStatus } from '../lib/backupStatus';
import { formatBytes, formatDateTime } from '../lib/format';
import { driveBackupAvailable, loadGoogleSignIn } from '../lib/googleAuth';
import { promptInstall, useCanInstall } from '../lib/install';
import { useBackupFlow } from '../lib/useBackupFlow';
import { t } from '../strings';

async function estimateUsage(): Promise<number | null> {
  try {
    return (await navigator.storage?.estimate?.())?.usage ?? null;
  } catch {
    return null;
  }
}

export function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { lastBackupAt } = useBackupStatus();
  const [usage, setUsage] = useState<number | null | undefined>(undefined);
  const canInstall = useCanInstall();
  const trashCount = useLiveQuery(async () => (await listTrash()).length);
  const showDrive = driveBackupAvailable();

  const [usageCheck, setUsageCheck] = useState(0);
  const refreshUsage = useCallback(() => setUsageCheck((n) => n + 1), []);
  const flow = useBackupFlow({ onRestored: refreshUsage });
  const { busy, driveBackups } = flow;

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
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => flow.downloadToFile()}
            disabled={busy}
          >
            <Download size={18} aria-hidden="true" />
            {t.downloadBackup}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
          >
            <Upload size={18} aria-hidden="true" />
            {t.restoreFromFile}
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
              if (file) flow.restoreFile(file);
            }}
          />
        </div>
        {showDrive && (
          <div className="settings-actions">
            <button
              type="button"
              className="btn"
              onClick={() => flow.backupToDrive()}
              disabled={busy}
            >
              <CloudUpload size={18} aria-hidden="true" />
              {t.backUpToDrive}
            </button>
            <button type="button" className="btn" onClick={() => flow.listDrive()} disabled={busy}>
              <CloudDownload size={18} aria-hidden="true" />
              {t.restoreFromDrive}
            </button>
          </div>
        )}
        {driveBackups && driveBackups.length > 0 && (
          <section className="drive-list" aria-labelledby="drive-list-title">
            <h3 id="drive-list-title">{t.driveBackupsTitle}</h3>
            {driveBackups.map((b) => {
              const when = formatDateTime(new Date(b.createdTime));
              return (
                <button
                  key={b.id}
                  type="button"
                  className="drive-item"
                  aria-label={t.restoreDriveBackup(when)}
                  disabled={busy}
                  onClick={() => flow.askRestoreDrive(b)}
                >
                  <span>{when}</span>
                  <span className="drive-size">{formatBytes(b.size)}</span>
                </button>
              );
            })}
          </section>
        )}
      </section>

      <section className="card settings-section" aria-labelledby="trash-title">
        <h2 id="trash-title">{t.trash}</h2>
        <div className="settings-actions">
          <Link className="btn" to="/trash">
            <Trash2 size={18} aria-hidden="true" />
            {t.trashCount(trashCount ?? 0)}
          </Link>
        </div>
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

      <BackupDialog state={flow.dialog} onClose={flow.close} />
    </>
  );
}
