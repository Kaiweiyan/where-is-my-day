// Numbers for the Stats page (spec: 統計). Pure functions over live entries.

import { addDays } from '../lib/dates';
import type { Entry, Mood } from './db';
import { countTags } from './tags';

/** rad is the best day (5), awful the worst (1). */
export const MOOD_SCORE: Record<Mood, number> = { rad: 5, good: 4, meh: 3, bad: 2, awful: 1 };

/**
 * One item per day that has entries: the mood of that day's newest entry with a mood, or null.
 * Several entries on one day only happen after restoring a backup.
 */
export function dayMoods(entries: Entry[]): Map<string, Mood | null> {
  const best = new Map<string, { mood: Mood | null; at: number }>();
  for (const e of entries) {
    const found = best.get(e.date);
    if (!found) best.set(e.date, { mood: e.mood ?? null, at: e.mood ? e.createdAt : -Infinity });
    else if (e.mood && e.createdAt > found.at) best.set(e.date, { mood: e.mood, at: e.createdAt });
  }
  return new Map([...best].map(([date, { mood }]) => [date, mood]));
}

/**
 * Days in a row with entries. `current` counts back from today, or from yesterday while today
 * is still unwritten. Entries dated after today don't count.
 */
export function streaks(
  dates: Iterable<string>,
  today: string,
): { current: number; longest: number } {
  const days = new Set([...dates].filter((d) => d <= today));
  let longest = 0;
  let run = 0;
  let prev = '';
  for (const d of [...days].sort()) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  let current = 0;
  let d = days.has(today) ? today : addDays(today, -1);
  while (days.has(d)) {
    current++;
    d = addDays(d, -1);
  }
  return { current, longest };
}

export const photoCount = (entries: Entry[]) => entries.reduce((n, e) => n + e.photoIds.length, 0);

/** A period of whole days, both ends included. */
export interface Period {
  from: string;
  to: string;
}

export const monthPeriod = (month: string): Period => ({
  from: `${month}-01`,
  to: addDays(`${month}-01`, new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate() - 1),
});

export const yearPeriod = (year: string): Period => ({
  from: `${year}-01-01`,
  to: `${year}-12-31`,
});

const inPeriod = (date: string, p: Period) => date >= p.from && date <= p.to;

export interface MoodMix {
  /** Days in the period with entries. */
  days: number;
  /** Days with entries but no mood. */
  noMood: number;
  counts: Record<Mood, number>;
  /** Days with a mood (the sum of counts). */
  withMood: number;
}

export function moodMix(days: Map<string, Mood | null>, p: Period): MoodMix {
  const counts: Record<Mood, number> = { rad: 0, good: 0, meh: 0, bad: 0, awful: 0 };
  let total = 0;
  let noMood = 0;
  for (const [date, mood] of days) {
    if (!inPeriod(date, p)) continue;
    total++;
    if (mood) counts[mood]++;
    else noMood++;
  }
  return { days: total, noMood, counts, withMood: total - noMood };
}

/** Score of each day of the month (index 0 is the 1st), null when it has no mood. */
export function dailyScores(days: Map<string, Mood | null>, month: string): (number | null)[] {
  const p = monthPeriod(month);
  const out: (number | null)[] = [];
  for (let d = p.from; d <= p.to; d = addDays(d, 1)) {
    const mood = days.get(d);
    out.push(mood ? MOOD_SCORE[mood] : null);
  }
  return out;
}

/**
 * Average score of each 7-day stretch of the year, counted from January 1 (the last stretch
 * is one or two days long); null when a stretch has no mood.
 */
export function weeklyScores(days: Map<string, Mood | null>, year: string): (number | null)[] {
  const p = yearPeriod(year);
  const sums: { total: number; n: number }[] = [];
  let i = 0;
  for (let d = p.from; d <= p.to; d = addDays(d, 1), i++) {
    const week = Math.floor(i / 7);
    sums[week] ??= { total: 0, n: 0 };
    const mood = days.get(d);
    if (mood) {
      sums[week].total += MOOD_SCORE[mood];
      sums[week].n++;
    }
  }
  return sums.map((s) => (s.n ? s.total / s.n : null));
}

export const TOP_TAGS = 5;

export const topTags = (entries: Entry[], p: Period) =>
  countTags(entries.filter((e) => inPeriod(e.date, p))).slice(0, TOP_TAGS);
