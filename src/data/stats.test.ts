import { describe, expect, it } from 'vitest';
import type { Entry, Mood } from './db';
import {
  dailyScores,
  dayMoods,
  monthPeriod,
  moodMix,
  photoCount,
  streaks,
  topTags,
  weeklyScores,
  yearPeriod,
} from './stats';

let n = 0;
const entry = (date: string, extra: Partial<Entry> = {}): Entry => ({
  id: `e${++n}`,
  date,
  title: '',
  content: 'x',
  photoIds: [],
  createdAt: n,
  updatedAt: n,
  ...extra,
});

const moods = (pairs: [string, Mood | null][]) => new Map(pairs);

describe('dayMoods', () => {
  it('keeps one mood per day: the newest entry that has one', () => {
    const days = dayMoods([
      entry('2026-11-01', { mood: 'bad', createdAt: 1 }),
      entry('2026-11-01', { mood: 'good', createdAt: 5 }),
      entry('2026-11-01', { createdAt: 9 }),
      entry('2026-11-02'),
      entry('2026-11-03', { createdAt: 1 }),
      entry('2026-11-03', { mood: 'meh', createdAt: 0 }),
    ]);
    expect([...days]).toEqual([
      ['2026-11-01', 'good'],
      ['2026-11-02', null],
      ['2026-11-03', 'meh'],
    ]);
  });
});

describe('streaks', () => {
  const today = '2026-12-03';

  it('counts the run ending today', () => {
    expect(streaks(['2026-12-01', '2026-12-02', '2026-12-03'], today)).toEqual({
      current: 3,
      longest: 3,
    });
  });

  it("keeps the run going while today isn't written yet", () => {
    expect(streaks(['2026-12-01', '2026-12-02'], today).current).toBe(2);
  });

  it('is broken by a missing day before yesterday', () => {
    expect(streaks(['2026-11-30', '2026-12-01'], today).current).toBe(0);
  });

  it('finds the longest run across months and ignores future days', () => {
    const dates = [
      '2026-10-30',
      '2026-10-31',
      '2026-11-01',
      '2026-11-05',
      '2026-12-04',
      '2026-12-05',
    ];
    expect(streaks(dates, today)).toEqual({ current: 0, longest: 3 });
  });

  it('is zero without entries', () => {
    expect(streaks([], today)).toEqual({ current: 0, longest: 0 });
  });
});

it('photoCount adds up every photo', () => {
  expect(photoCount([entry('2026-11-01', { photoIds: ['a', 'b'] }), entry('2026-11-02')])).toBe(2);
});

describe('periods', () => {
  it('cover whole months, including February in a leap year', () => {
    expect(monthPeriod('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(monthPeriod('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(yearPeriod('2026')).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });
});

describe('moodMix', () => {
  it('counts days in the period by mood', () => {
    const mix = moodMix(
      moods([
        ['2026-10-31', 'rad'],
        ['2026-11-01', 'good'],
        ['2026-11-02', 'good'],
        ['2026-11-03', null],
        ['2026-11-30', 'awful'],
      ]),
      monthPeriod('2026-11'),
    );
    expect(mix).toEqual({
      days: 4,
      noMood: 1,
      withMood: 3,
      counts: { rad: 0, good: 2, meh: 0, bad: 0, awful: 1 },
    });
  });
});

describe('scores', () => {
  it('gives one score per day of the month', () => {
    const scores = dailyScores(
      moods([
        ['2026-11-01', 'rad'],
        ['2026-11-02', null],
        ['2026-11-30', 'awful'],
      ]),
      '2026-11',
    );
    expect(scores).toHaveLength(30);
    expect(scores.slice(0, 3)).toEqual([5, null, null]);
    expect(scores[29]).toBe(1);
  });

  it('averages each 7 days from January 1', () => {
    const scores = weeklyScores(
      moods([
        ['2026-01-01', 'rad'],
        ['2026-01-07', 'meh'],
        ['2026-01-08', 'bad'],
        ['2026-12-31', 'good'],
      ]),
      '2026',
    );
    expect(scores).toHaveLength(53);
    expect(scores[0]).toBe(4);
    expect(scores[1]).toBe(2);
    expect(scores[2]).toBeNull();
    expect(scores[52]).toBe(4);
  });
});

describe('topTags', () => {
  it('ranks the tags used in the period, at most five', () => {
    const entries = [
      entry('2026-11-01', { tags: ['Work', 'coffee'] }),
      entry('2026-11-02', { tags: ['work', 'run'] }),
      entry('2026-11-03', { tags: ['a', 'b', 'c', 'd'] }),
      entry('2026-10-01', { tags: ['old', 'old2'] }),
    ];
    expect(topTags(entries, monthPeriod('2026-11'))).toEqual([
      { tag: 'Work', count: 2 },
      { tag: 'a', count: 1 },
      { tag: 'b', count: 1 },
      { tag: 'c', count: 1 },
      { tag: 'coffee', count: 1 },
    ]);
  });
});
