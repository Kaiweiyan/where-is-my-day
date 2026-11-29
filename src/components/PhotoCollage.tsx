import type { Photo } from '../data/db';
import { t } from '../strings';
import { BlobImage } from './BlobImage';

/** A single photo keeps its own shape, within 4:5 (tall) and 16:9 (wide). */
const singleRatio = (p: Photo) => Math.min(16 / 9, Math.max(4 / 5, p.width / p.height || 1));

interface Props {
  photos: Photo[];
  /** When given, each photo is a button (entry page); otherwise the collage is just a picture. */
  onOpen?: (index: number) => void;
}

/** Large rounded photo block: 1 full width, 2 side by side, 3 one big + two, 4 as 2×2. */
export function PhotoCollage({ photos, onOpen }: Props) {
  const shown = photos.slice(0, 4);
  if (shown.length === 0) return null;
  return (
    <div
      className={`collage collage-${shown.length}`}
      style={shown.length === 1 ? { aspectRatio: singleRatio(shown[0]) } : undefined}
    >
      {shown.map((p, i) => {
        const img = (
          <BlobImage blob={p.blob} alt={t.photoAlt(i + 1)} loading="lazy" decoding="async" />
        );
        return onOpen ? (
          <button key={p.id} type="button" className="collage-cell" onClick={() => onOpen(i)}>
            {img}
          </button>
        ) : (
          <div key={p.id} className="collage-cell">
            {img}
          </div>
        );
      })}
    </div>
  );
}
