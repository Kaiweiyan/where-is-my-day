import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, SmilePlus } from 'lucide-react';
import { Link } from 'react-router';
import { BackupReminder } from '../components/BackupReminder';
import { MoodFace } from '../components/MoodFace';
import { PhotoCollage } from '../components/PhotoCollage';
import type { Entry } from '../data/db';
import { getPhotos, groupByMonth, listEntries } from '../data/entries';
import { dayOfMonth, formatMonth, formatWeekday } from '../lib/dates';
import { t } from '../strings';

export function TimelinePage() {
  const entries = useLiveQuery(listEntries);

  return (
    <>
      <header className="page-header">
        <h1 className="app-title">{t.appName}</h1>
      </header>

      {entries && <BackupReminder entryCount={entries.length} />}

      {entries && entries.length === 0 && (
        <div className="empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyBody}</p>
        </div>
      )}

      {entries &&
        groupByMonth(entries).map((g) => (
          <section key={g.month} className="month">
            <h2 className="month-title">{formatMonth(`${g.month}-01`)}</h2>
            {g.entries.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </section>
        ))}

      <Link to="/new" className="fab" aria-label={t.newEntry}>
        <Plus size={24} aria-hidden="true" />
      </Link>
    </>
  );
}

function EntryCard({ entry }: { entry: Entry }) {
  return (
    <Link to={`/entry/${entry.id}`} className="card entry-card">
      <div className="card-date">
        <b>{dayOfMonth(entry.date)}</b>
        <span>{formatWeekday(entry.date)}</span>
        <span className="card-mood">
          {entry.mood ? (
            <MoodFace mood={entry.mood} size={36} />
          ) : (
            <span className="mood-missing" role="img" aria-label={t.noMood} title={t.noMood}>
              <SmilePlus size={22} aria-hidden="true" />
            </span>
          )}
        </span>
      </div>
      {entry.title && <h3 className="card-title">{entry.title}</h3>}
      {entry.content && <p className="card-preview">{entry.content}</p>}
      {!!entry.tags?.length && (
        <p className="tag-chips card-tags">
          {entry.tags.map((tag) => (
            <span key={tag} className="tag-chip">
              #{tag}
            </span>
          ))}
        </p>
      )}
      {entry.photoIds.length > 0 && <CardPhotos entry={entry} />}
    </Link>
  );
}

function CardPhotos({ entry }: { entry: Entry }) {
  const photos = useLiveQuery(() => getPhotos(entry), [entry.photoIds.join()]);
  return photos ? <PhotoCollage photos={photos} /> : null;
}
