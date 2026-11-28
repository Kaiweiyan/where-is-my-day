import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { BlobImage } from '../components/BlobImage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MoodFace } from '../components/MoodFace';
import { PhotoViewer } from '../components/PhotoViewer';
import { MOOD_BY_KEY } from '../data/moods';
import { deleteEntry, getEntry, getPhotos } from '../data/entries';
import { formatFullDate } from '../lib/dates';
import { clearDraft, draftKey } from '../lib/drafts';
import { useLeave } from '../lib/useLeave';
import { t } from '../strings';
import { NotFound } from './NotFound';

export function EntryPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const leave = useLeave();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // undefined = loading, null = not found
  const entry = useLiveQuery(() => getEntry(id).then((e) => e ?? null), [id]);
  const closeConfirm = useCallback(() => setConfirming(false), []);
  const [viewing, setViewing] = useState<number | null>(null);
  const closeViewer = useCallback(() => setViewing(null), []);
  const photos = useLiveQuery(async () => {
    const e = await getEntry(id);
    return e ? getPhotos(e) : [];
  }, [id]);

  if (entry === undefined || deleting) return null;
  if (entry === null) return <NotFound />;

  const onDelete = async () => {
    setDeleting(true);
    await deleteEntry(entry.id);
    clearDraft(draftKey(entry.id));
    navigate('/', { replace: true });
  };

  return (
    <>
      <header className="top-bar">
        <button type="button" className="icon-btn" aria-label={t.back} onClick={() => leave('/')}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <div className="top-bar-actions">
          <Link to={`/entry/${entry.id}/edit`} className="icon-btn" aria-label={t.edit}>
            <Pencil size={20} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="icon-btn"
            aria-label={t.delete}
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <article className="card entry-view">
        <p className="entry-date">{formatFullDate(entry.date)}</p>
        {entry.mood && (
          <p className="entry-mood" style={{ color: MOOD_BY_KEY[entry.mood].color }}>
            <MoodFace mood={entry.mood} size={32} decorative />
            {MOOD_BY_KEY[entry.mood].label}
          </p>
        )}
        {entry.title && <h1 className="entry-title">{entry.title}</h1>}
        {entry.content && <p className="entry-content">{entry.content}</p>}
        {photos && photos.length > 0 && (
          <div className="entry-photos">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className="entry-photo"
                onClick={() => setViewing(i)}
              >
                <BlobImage blob={p.blob} alt={t.photoAlt(i + 1)} />
              </button>
            ))}
          </div>
        )}
      </article>

      {photos && viewing !== null && (
        <PhotoViewer
          photos={photos}
          index={viewing}
          onIndexChange={setViewing}
          onClose={closeViewer}
        />
      )}

      <ConfirmDialog
        open={confirming}
        title={t.deleteThisEntry}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={onDelete}
        onCancel={closeConfirm}
      />
    </>
  );
}
