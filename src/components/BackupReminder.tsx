import { CloudAlert } from 'lucide-react';
import { daysSince, shouldRemind, snoozeReminder, useBackupStatus } from '../lib/backupStatus';
import { useDownloadBackup } from '../lib/useDownloadBackup';
import { t } from '../strings';

/** Shown above the timeline when the diary hasn't been backed up for a while. */
export function BackupReminder({ entryCount }: { entryCount: number }) {
  const status = useBackupStatus();
  const backup = useDownloadBackup();
  if (!shouldRemind(status, entryCount)) return null;

  const body =
    status.lastBackupAt === null
      ? t.reminderNever
      : t.reminderStale(daysSince(status.lastBackupAt));

  return (
    <section className="reminder" aria-labelledby="reminder-title">
      <CloudAlert size={22} aria-hidden="true" className="reminder-icon" />
      <div className="reminder-body">
        <h2 id="reminder-title">{t.reminderTitle}</h2>
        <p>{body}</p>
        <div className="reminder-actions">
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => backup.run()}
            disabled={backup.busy}
          >
            {backup.busy ? t.preparingBackup : t.backUpNow}
          </button>
          <button type="button" className="btn btn-small" onClick={() => snoozeReminder()}>
            {t.later}
          </button>
        </div>
      </div>
    </section>
  );
}
