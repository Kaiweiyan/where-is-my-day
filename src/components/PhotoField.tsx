import { ImagePlus, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { PHOTOS_MAX, type PhotoData } from '../data/entries';
import { HeicUnavailableError } from '../lib/heic';
import { processImage } from '../lib/images';
import { uuid } from '../lib/uuid';
import { t } from '../strings';
import { BlobImage } from './BlobImage';

interface Props {
  photos: PhotoData[];
  onChange: (update: (photos: PhotoData[]) => PhotoData[]) => void;
}

/** Up to PHOTOS_MAX square thumbnails with remove buttons, plus an "Add photo" tile. */
export function PhotoField({ photos, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const onFiles = async (files: File[]) => {
    const room = PHOTOS_MAX - photos.length;
    const picked = files.slice(0, room);
    setNotice(files.length > room ? t.photoLimit : null);
    setBusy(true);
    try {
      for (const file of picked) {
        try {
          const img = await processImage(file);
          const photo: PhotoData = { id: uuid(), ...img, createdAt: Date.now() };
          onChange((list) => (list.length < PHOTOS_MAX ? [...list, photo] : list));
        } catch (e) {
          setNotice(e instanceof HeicUnavailableError ? t.heicNeedsNetwork : t.photoFailed);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-field">
      <div className="photo-grid">
        {photos.map((p, i) => (
          <div key={p.id} className="photo-tile">
            <BlobImage blob={p.thumb} alt={t.photoAlt(i + 1)} />
            <button
              type="button"
              className="photo-remove"
              aria-label={`${t.removePhoto} ${i + 1}`}
              onClick={() => {
                setNotice(null);
                onChange((list) => list.filter((x) => x.id !== p.id));
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
        {photos.length < PHOTOS_MAX && (
          <button
            type="button"
            className="photo-tile photo-add"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            aria-busy={busy}
          >
            <ImagePlus size={24} aria-hidden="true" />
            <span>{busy ? t.processingPhotos : t.addPhoto}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        hidden
        aria-label={t.addPhoto}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ''; // allow picking the same file again
          if (files.length) onFiles(files);
        }}
      />
      {notice && (
        <p className="field-note" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
