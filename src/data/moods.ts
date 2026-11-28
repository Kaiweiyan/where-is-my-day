import type { Mood } from './db';

/** One stroke or shape of a face, drawn in a 40×40 viewBox. */
export type FacePart =
  | { kind: 'dot'; cx: number; cy: number }
  | { kind: 'line'; d: string }
  | { kind: 'fill'; d: string }
  /** a line drawn in the face's own color, e.g. the tongue on a filled mouth */
  | { kind: 'cutout'; d: string };

export interface MoodDef {
  key: Mood;
  label: string;
  color: string;
  parts: FacePart[];
}

/** Ink used for every face's features; readable on all mood colors and themes. */
export const FACE_INK = '#2B2420';

const dotEyes: FacePart[] = [
  { kind: 'dot', cx: 13, cy: 18 },
  { kind: 'dot', cx: 27, cy: 18 },
];

/** Order matters: it is the order of the mood picker, best to worst. */
export const MOODS: MoodDef[] = [
  {
    key: 'rad',
    label: 'rad',
    color: '#6E9E8A',
    parts: [
      { kind: 'line', d: 'M9 16q3.5-4 7 0M24 16q3.5-4 7 0' },
      { kind: 'fill', d: 'M11 22h18a9 9 0 0 1-18 0z' },
      { kind: 'cutout', d: 'M15 28.5q5 3 10 0' },
    ],
  },
  {
    key: 'good',
    label: 'good',
    color: '#9AAE5B',
    parts: [...dotEyes, { kind: 'line', d: 'M15 24.5q5 4.5 10 0' }],
  },
  {
    key: 'meh',
    label: 'meh',
    color: '#7C9CB4',
    parts: [...dotEyes, { kind: 'line', d: 'M15 26h10' }],
  },
  {
    key: 'bad',
    label: 'bad',
    color: '#D08C4A',
    parts: [
      { kind: 'line', d: 'M9 12.5q3-3 6-0.5M25 12q3-2.5 6 0.5' },
      { kind: 'dot', cx: 13, cy: 19 },
      { kind: 'dot', cx: 27, cy: 19 },
      { kind: 'line', d: 'M15 29q5-5.5 10 0' },
    ],
  },
  {
    key: 'awful',
    label: 'awful',
    color: '#B5524A',
    parts: [
      { kind: 'line', d: 'M10 15l5.5 3-5.5 3M30 15l-5.5 3 5.5 3' },
      { kind: 'line', d: 'M14 30q6-6.5 12 0' },
    ],
  },
];

export const MOOD_BY_KEY = Object.fromEntries(MOODS.map((m) => [m.key, m])) as Record<
  Mood,
  MoodDef
>;

export const isMood = (v: unknown): v is Mood =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(MOOD_BY_KEY, v);
