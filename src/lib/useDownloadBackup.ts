import { useCallback, useState } from 'react';
import { exportBackup } from '../data/backup';
import { recordBackup } from './backupStatus';
import { todayISO } from './dates';
import { downloadFile } from './download';

/** "Download backup": one .zip with every entry and photo; records the backup time. */
export function useDownloadBackup() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async () => {
    setBusy(true);
    try {
      downloadFile(await exportBackup(), `where-is-my-day-${todayISO()}.zip`);
      recordBackup();
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, run };
}
