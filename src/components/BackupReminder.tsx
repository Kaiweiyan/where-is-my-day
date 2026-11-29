import { CloudAlert } from 'lucide-react';
import {
  daysSince,
  isOldFormat,
  shouldRemind,
  snoozeReminder,
  useBackupStatus,
} from '../lib/backupStatus';
import { useBackupFlow } from '../lib/useBackupFlow';
import { t } from '../strings';
import { BackupDialog } from './BackupDialog';

/** Shown above the timeline when the diary hasn't been backed up for a while. */
export function BackupReminder({ entryCount }: { entryCount: number }) {
  const status = useBackupStatus();
  const flow = useBackupFlow();
  const due = shouldRemind(status, entryCount);

  const body =
    status.lastBackupAt === null
      ? t.reminderNever
      : isOldFormat(status)
        ? t.reminderOldFormat
        : t.reminderStale(daysSince(status.lastBackupAt));

  // The dialog stays mounted: it reports success after the reminder itself has gone.
  return (
    <>
      {due && (
        <section className="reminder" aria-labelledby="reminder-title">
          <CloudAlert size={22} aria-hidden="true" className="reminder-icon" />
          <div className="reminder-body">
            <h2 id="reminder-title">{t.reminderTitle}</h2>
            <p>{body}</p>
            <div className="reminder-actions">
              <button
                type="button"
                className="btn btn-primary btn-small"
                onClick={() => flow.downloadToFile()}
                disabled={flow.busy}
              >
                {t.backUpNow}
              </button>
              <button type="button" className="btn btn-small" onClick={() => snoozeReminder()}>
                {t.later}
              </button>
            </div>
          </div>
        </section>
      )}
      <BackupDialog state={flow.dialog} onClose={flow.close} />
    </>
  );
}
