import type { Mood } from '../data/db';
import { FACE_INK, MOOD_BY_KEY } from '../data/moods';

interface Props {
  mood: Mood;
  size?: number;
  /** Set when a visible label already names the mood. */
  decorative?: boolean;
}

export function MoodFace({ mood, size = 24, decorative = false }: Props) {
  const m = MOOD_BY_KEY[mood];
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': m.label };
  return (
    <svg className="mood-face" width={size} height={size} viewBox="0 0 40 40" {...a11y}>
      <circle cx="20" cy="20" r="20" fill={m.color} />
      {m.parts.map((p, i) => {
        switch (p.kind) {
          case 'dot':
            return <circle key={i} cx={p.cx} cy={p.cy} r="2.4" fill={FACE_INK} />;
          case 'fill':
            return <path key={i} d={p.d} fill={FACE_INK} />;
          case 'line':
          case 'cutout':
            return (
              <path
                key={i}
                d={p.d}
                fill="none"
                stroke={p.kind === 'line' ? FACE_INK : m.color}
                strokeWidth={p.kind === 'line' ? 2.2 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
        }
      })}
    </svg>
  );
}
