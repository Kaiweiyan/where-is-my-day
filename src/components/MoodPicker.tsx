import { useId } from 'react';
import type { Mood } from '../data/db';
import { MOODS } from '../data/moods';
import { t } from '../strings';
import { MoodFace } from './MoodFace';

interface Props {
  value?: Mood;
  onChange: (mood: Mood | undefined) => void;
}

const FACE_SIZE = 52;

/** Five large faces; tap to pick, tap the picked one again to clear. */
export function MoodPicker({ value, onChange }: Props) {
  const titleId = useId();
  return (
    <div className="mood-block" role="group" aria-labelledby={titleId}>
      <p id={titleId} className="mood-question">
        {t.howWasYourDay}
      </p>
      <div className={value ? 'mood-picker has-value' : 'mood-picker'}>
        {MOODS.map((m) => {
          const selected = value === m.key;
          return (
            <button
              key={m.key}
              type="button"
              className={selected ? 'mood-option selected' : 'mood-option'}
              style={
                selected
                  ? { background: `color-mix(in srgb, ${m.color} 28%, transparent)` }
                  : undefined
              }
              aria-pressed={selected}
              onClick={() => onChange(selected ? undefined : m.key)}
            >
              <MoodFace mood={m.key} size={FACE_SIZE} decorative />
              <span style={{ color: m.color }}>{m.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
