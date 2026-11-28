import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Photo } from '../data/db';
import { t } from '../strings';
import { BlobImage } from './BlobImage';

interface Props {
  photos: Photo[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}

const SWIPE_PX = 50;

/** Full-screen photo viewer: arrows, arrow keys, or swipe to move; X or Esc to close. */
export function PhotoViewer({ photos, index, onIndexChange, onClose }: Props) {
  const touchX = useRef<number | null>(null);
  const n = photos.length;
  const go = (delta: number) => onIndexChange((index + delta + n) % n);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onIndexChange((index - 1 + n) % n);
      else if (e.key === 'ArrowRight') onIndexChange((index + 1) % n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, n, onClose, onIndexChange]);

  const photo = photos[index];
  if (!photo) return null;

  return (
    <div
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={t.photoOf(index + 1, n)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null || n < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx > SWIPE_PX) go(-1);
        else if (dx < -SWIPE_PX) go(1);
      }}
    >
      <div className="viewer-top">
        <span className="viewer-count">{t.photoOf(index + 1, n)}</span>
        <button type="button" className="icon-btn" aria-label={t.close} onClick={onClose} autoFocus>
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <BlobImage className="viewer-img" blob={photo.blob} alt={t.photoAlt(index + 1)} />
      {n > 1 && (
        <>
          <button
            type="button"
            className="icon-btn viewer-prev"
            aria-label={t.previousPhoto}
            onClick={() => go(-1)}
          >
            <ChevronLeft size={28} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn viewer-next"
            aria-label={t.nextPhoto}
            onClick={() => go(1)}
          >
            <ChevronRight size={28} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
