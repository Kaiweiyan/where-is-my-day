import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Entry } from '../data/db';
import {
  DayTakenError,
  deleteEntry,
  emptyTrash,
  entryLabel,
  listTrash,
  purgeTrash,
  restoreFromTrash,
} from '../data/entries';
import { daysSince } from '../lib/backupStatus';
import { formatFullDate, formatShortDate } from '../lib/dates';
import { useLeave } from '../lib/useLeave';
import { t } from '../strings';

type Confirm = { kind: 'one'; entry: Entry } | { kind: 'all' } | null;

export function TrashPage() {
  const leave = useLeave();
  const entries = useLiveQuery(listTrash);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const restore = async (e: Entry) => {
    setNotice(null);
    try {
      await restoreFromTrash(e.id);
    } catch (err) {
      if (!(err instanceof DayTakenError)) throw err;
      setNotice(t.restoreDayTaken(formatShortDate(e.date)));
    }
  };
  const closeConfirm = useCallback(() => setConfirm(null), []);

  useEffect(() => {
    purgeTrash().catch((e) => console.warn('Could not purge the trash', e));
  }, []);

  const onConfirm = async () => {
    const c = confirm;
    setConfirm(null);
    if (c?.kind === 'all') await emptyTrash();
    else if (c?.kind === 'one') await deleteEntry(c.entry.id);
  };

  return (
    <>
      <header className="top-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label={t.back}
          onClick={() => leave('/settings')}
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <h1 className="top-bar-title">{t.trash}</h1>
        {entries && entries.length > 0 && (
          <button
            type="button"
            className="btn btn-small"
            onClick={() => setConfirm({ kind: 'all' })}
          >
            {t.emptyTrash}
          </button>
        )}
      </header>

      <p className="trash-note">{t.trashNote}</p>
      {notice && (
        <p className="field-error trash-notice" role="alert">
          {notice}
        </p>
      )}

      {entries && entries.length === 0 && (
        <div className="empty">
          <h2>{t.trashEmpty}</h2>
        </div>
      )}

      {entries?.map((e) => (
        <article key={e.id} className="card trash-item">
          <p className="trash-date">{formatFullDate(e.date)}</p>
          <h2 className="trash-label">{entryLabel(e, t.untitled)}</h2>
          <p className="trash-when">{t.deletedWhen(t.daysAgo(daysSince(e.deletedAt!)))}</p>
          <div className="trash-actions">
            <button type="button" className="btn btn-small" onClick={() => restore(e)}>
              <RotateCcw size={16} aria-hidden="true" />
              {t.restore}
            </button>
            <button
              type="button"
              className="btn btn-small btn-danger"
              onClick={() => setConfirm({ kind: 'one', entry: e })}
            >
              <Trash2 size={16} aria-hidden="true" />
              {t.deleteForever}
            </button>
          </div>
        </article>
      ))}

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'all' ? t.emptyTrashQuestion : t.deleteForeverQuestion}
        confirmLabel={confirm?.kind === 'all' ? t.emptyTrash : t.deleteForever}
        cancelLabel={t.cancel}
        onConfirm={onConfirm}
        onCancel={closeConfirm}
      />
    </>
  );
}
