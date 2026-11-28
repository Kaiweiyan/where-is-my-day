import { Download, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ThemePicker } from '../components/ThemePicker';
import { exportBackup, importBackup, InvalidBackupError } from '../data/backup';
import { todayISO } from '../lib/dates';
import { promptInstall, useCanInstall } from '../lib/install';
import { t } from '../strings';

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function estimateUsage(): Promise<number | null> {
  try {
    return (await navigator.storage?.estimate?.())?.usage ?? null;
  } catch {
    return null;
  }
}

type Busy = 'export' | 'import' | null;

export function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [usage, setUsage] = useState<number | null | undefined>(undefined);
  const canInstall = useCanInstall();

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

  const onExport = async () => {
    setBusy('export');
    setMessage(null);
    try {
      download(await exportBackup(), `where-is-my-day-${todayISO()}.zip`);
    } finally {
      setBusy(null);
    }
  };

  const onImport = async (file: File) => {
    setBusy('import');
    setMessage(null);
    try {
      const r = await importBackup(await file.arrayBuffer());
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
        <p className="settings-note">{t.backupNote}</p>
        <div className="settings-actions">
          <button type="button" className="btn" onClick={onExport} disabled={busy !== null}>
            <Download size={18} aria-hidden="true" />
            {busy === 'export' ? t.exporting : t.export}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileRef.current?.click()}
            disabled={busy !== null}
          >
            <Upload size={18} aria-hidden="true" />
            {busy === 'import' ? t.importing : t.import}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".zip,application/zip"
            hidden
            aria-label={t.import}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onImport(file);
            }}
          />
        </div>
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
