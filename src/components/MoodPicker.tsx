import type { Mood } from '../data/db';
import { MOODS } from '../data/moods';
import { t } from '../strings';
import { MoodFace } from './MoodFace';

interface Props {
  value?: Mood;
  onChange: (mood: Mood | undefined) => void;
}

/** Five faces; tap to pick, tap the picked one again to clear. */
export function MoodPicker({ value, onChange }: Props) {
  return (
    <div className="mood-picker" role="group" aria-label={t.mood}>
      {MOODS.map((m) => {
        const selected = value === m.key;
        return (
          <button
            key={m.key}
            type="button"
            className={selected ? 'mood-option selected' : 'mood-option'}
            aria-pressed={selected}
            onClick={() => onChange(selected ? undefined : m.key)}
          >
            <MoodFace mood={m.key} size={40} decorative />
            <span style={{ color: m.color }}>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
