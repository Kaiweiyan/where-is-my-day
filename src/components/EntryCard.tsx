import { useLiveQuery } from 'dexie-react-hooks';
import { SmilePlus } from 'lucide-react';
import { Link } from 'react-router';
import type { Entry } from '../data/db';
import { getPhotos } from '../data/entries';
import { dayOfMonth, formatWeekday } from '../lib/dates';
import { t } from '../strings';
import { MoodFace } from './MoodFace';
import { PhotoCollage } from './PhotoCollage';

/** A diary card, as on the timeline and in search results. */
export function EntryCard({ entry }: { entry: Entry }) {
  return (
    <Link to={`/entry/${entry.id}`} className="card entry-card" data-entry-id={entry.id}>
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
