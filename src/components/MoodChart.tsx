import { MOODS } from '../data/moods';
import { MOOD_SCORE } from '../data/stats';
import { MoodFace } from './MoodFace';

const HEIGHT = 150;
const TOP = 10;
const BOTTOM = 22;
const FACE = 18;
const COLOR_BY_SCORE = Object.fromEntries(MOODS.map((m) => [MOOD_SCORE[m.key], m.color]));

/** Score 5 (rad) at the top, 1 (awful) at the bottom. */
const yOf = (score: number) => TOP + ((5 - score) / 4) * (HEIGHT - TOP - BOTTOM);
/** Points sit between 4% and 96% of the width, so the first and last labels fit. */
const xOf = (i: number, count: number) => 4 + (count > 1 ? i / (count - 1) : 0.5) * 92;

interface Props {
  /** One value per day (style 'days') or per week (style 'weeks'); null leaves a gap. */
  scores: (number | null)[];
  style: 'days' | 'weeks';
  /** Labels under the plot, at a position given in points (0 = first point). */
  labels: { at: number; text: string }[];
  label: string;
}

/**
 * The mood curve (spec: 統計 → Mood). Faces mark the five levels on the left; x positions are
 * percentages so the plot fills any width without measuring it.
 */
export function MoodChart({ scores, style, labels, label }: Props) {
  const n = scores.length;
  const pct = (i: number) => `${xOf(i, n)}%`;
  const lineColor = style === 'days' ? 'var(--sub)' : 'var(--acc)';

  return (
    <div className="mood-chart">
      <div className="mood-chart-faces" style={{ height: HEIGHT }} aria-hidden="true">
        {MOODS.map((m) => (
          <span key={m.key} style={{ top: yOf(MOOD_SCORE[m.key]) - FACE / 2 }}>
            <MoodFace mood={m.key} size={FACE} decorative />
          </span>
        ))}
      </div>
      <svg className="mood-chart-plot" height={HEIGHT} role="img" aria-label={label}>
        {[5, 4, 3, 2, 1].map((s) => (
          <line key={s} x1="0" x2="100%" y1={yOf(s)} y2={yOf(s)} className="mood-chart-grid" />
        ))}
        {scores.map((s, i) => {
          const next = scores[i + 1];
          if (s == null || next == null) return null;
          return (
            <line
              key={`l${i}`}
              x1={pct(i)}
              x2={pct(i + 1)}
              y1={yOf(s)}
              y2={yOf(next)}
              stroke={lineColor}
              strokeWidth={style === 'days' ? 1.6 : 2.2}
              strokeLinecap="round"
              opacity={style === 'days' ? 0.7 : 1}
            />
          );
        })}
        {scores.map((s, i) => {
          if (s == null) return null;
          if (style === 'days')
            return (
              <circle
                key={`p${i}`}
                cx={pct(i)}
                cy={yOf(s)}
                r={4}
                fill={COLOR_BY_SCORE[s]}
                stroke="var(--card)"
                strokeWidth={1.5}
              />
            );
          // a week with no neighbours would draw nothing, so give it a dot
          const alone = scores[i - 1] == null && scores[i + 1] == null;
          return alone ? (
            <circle key={`p${i}`} cx={pct(i)} cy={yOf(s)} r={2.5} fill={lineColor} />
          ) : null;
        })}
        {labels.map((l) => (
          <text
            key={`${l.at}-${l.text}`}
            x={`${4 + (n > 1 ? l.at / (n - 1) : 0.5) * 92}%`}
            y={HEIGHT - 4}
            textAnchor="middle"
            className="mood-chart-label"
          >
            {l.text}
          </text>
        ))}
      </svg>
    </div>
  );
}
