import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Search } from 'lucide-react';
import { Link } from 'react-router';
import { BackupReminder } from '../components/BackupReminder';
import { EntryList } from '../components/EntryList';
import { listEntries } from '../data/entries';
import { TIMELINE_ANCHOR, useScrollAnchor } from '../lib/scrollAnchor';
import { t } from '../strings';

export function TimelinePage() {
  const entries = useLiveQuery(listEntries);
  useScrollAnchor(TIMELINE_ANCHOR, entries !== undefined);

  return (
    <>
      <header className="page-header timeline-header">
        <h1 className="app-title">{t.appName}</h1>
        <Link to="/search" className="icon-btn" aria-label={t.search}>
          <Search size={24} aria-hidden="true" />
        </Link>
      </header>

      {entries && <BackupReminder entryCount={entries.length} />}

      {entries && entries.length === 0 && (
        <div className="empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyBody}</p>
        </div>
      )}

      {entries && <EntryList entries={entries} />}

      <Link to="/new" className="fab" aria-label={t.newEntry}>
        <Plus size={24} aria-hidden="true" />
      </Link>
    </>
  );
}
