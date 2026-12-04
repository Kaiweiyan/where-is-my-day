// @vitest-environment node
// Builds docs/strings.md, the English / Chinese review table, from src/strings.ts, and the list of
// characters the Chinese interface font needs (spec: 介面語言); checks both are up to date.
// `npm run strings` rewrites them.

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dateTexts } from './lib/dates';
import type { Lang } from './lib/language';
import { SECTIONS, textsFor } from './strings';

const TABLE = new URL('../docs/strings.md', import.meta.url);
const UI_CHARS = new URL('./assets/fonts/ui-chars.txt', import.meta.url);
/** Written by `npm run ui-font`: the characters the subset font really has. */
const FONT_CHARS = new URL('./assets/fonts/jason-handwriting-ui.chars.txt', import.meta.url);

type Texts = ReturnType<typeof textsFor>;
interface Ctx {
  tx: Texts;
  d: ReturnType<typeof dateTexts>;
  time: string;
  dateTime: string;
}

/** Example blanks for each text that has them; one row of output per example. */
const SAMPLES: Record<string, (c: Ctx) => unknown[][]> = {
  daysAgo: () => [[0], [1], [3]],
  reminderStale: () => [[8]],
  dayTaken: ({ d }) => [[d.shortDate('2026-11-27')]],
  removeTag: () => [['travel']],
  photoOf: () => [[2, 4]],
  photoAlt: () => [[1]],
  entryCount: () => [[1], [3]],
  dayUnit: () => [[1], [3]],
  daysCount: () => [[1], [4]],
  daysWithoutMood: () => [[1], [2]],
  tagUses: () => [
    ['work', 1],
    ['work', 2],
  ],
  pixelsLabel: () => [
    ['2026', 1],
    ['2026', 120],
  ],
  trashCount: () => [[3]],
  deletedWhen: ({ tx }) => [[tx.daysAgo(0)], [tx.daysAgo(3)]],
  restoreDayTaken: ({ d }) => [[d.shortDate('2026-11-27')]],
  lastBackup: ({ tx }) => [[tx.daysAgo(2)]],
  storageUsed: () => [['12.3 MB']],
  version: () => [['0.5.0']],
  uploadingPercent: () => [[42]],
  downloadingPercent: () => [[42]],
  backupSummary: () => [
    [12, 5, '8.4 MB'],
    [1, 1, '0.9 MB'],
  ],
  todayAt: ({ time }) => [[time]],
  savedAs: () => [['where-is-my-day-2026-12-04.zip']],
  restoreSummary: () => [[3, 1, 0]],
  confirmRestoreBody: ({ dateTime }) => [[dateTime, '8.4 MB']],
  restoreDriveBackup: ({ dateTime }) => [[dateTime]],
};

const LANGS: Lang[] = ['en', 'zh'];
const SAMPLE_TIME = new Date(2026, 10, 29, 15, 30);

function ctx(language: Lang): Ctx {
  const locale = language === 'zh' ? 'zh-TW' : 'en-US';
  return {
    tx: textsFor(language),
    d: dateTexts(language),
    time: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(
      SAMPLE_TIME,
    ),
    dateTime: new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(SAMPLE_TIME),
  };
}

const cell = (v: unknown) => String(v).replaceAll('|', '\\|').replaceAll('\n', ' ');

/** Table rows `[key, English, 中文]` for one text. */
function rows(key: string, pair: { en: unknown; zh: unknown }): string[][] {
  const { en, zh } = pair;
  if (typeof en === 'function') {
    const out = LANGS.map((l) =>
      SAMPLES[key](ctx(l)).map((args) => (l === 'en' ? en : (zh as typeof en))(...args)),
    );
    return [[key, out[0].join('<br>'), out[1].join('<br>')]];
  }
  if (Array.isArray(en)) return [[key, en.join(' '), (zh as unknown[]).join(' ')]];
  if (typeof en === 'object' && en) {
    return Object.keys(en).map((k) => [
      `${key}.${k}`,
      (en as Record<string, unknown>)[k] as string,
      (zh as Record<string, unknown>)[k] as string,
    ]);
  }
  return [[key, en as string, zh as string]];
}

/** Every non-ASCII character the Chinese interface can show, sorted. */
function uiChars(): string {
  const texts: string[] = [];
  for (const [, section] of SECTIONS)
    for (const [key, pair] of Object.entries(section))
      for (const r of rows(key, pair)) texts.push(r[2]);
  const zh = dateTexts('zh');
  const c = ctx('zh');
  texts.push(zh.weekdayHeads.join(''), zh.fullDate('2026-11-27'), zh.shortDate('2026-11-27'));
  texts.push(zh.month('2026-11-01'), c.time, c.dateTime);
  // the time can be morning or afternoon
  texts.push(new Intl.DateTimeFormat('zh-TW', { hour: 'numeric' }).format(new Date(2026, 0, 1, 9)));
  const chars = new Set([...texts.join('')].filter((ch) => ch.codePointAt(0)! > 0x7f));
  return `${[...chars].sort().join('')}\n`;
}

function table(): string {
  const lines = [
    '# 介面文字中英對照',
    '',
    '由 `src/strings.ts` 產生，不要直接改這份檔案：改了 `src/strings.ts` 之後執行 `npm run strings` 更新。',
    '',
    '- 有空格要填的文字（日期、數字等）用範例值顯示，多個範例用換行隔開。',
    '- 中文介面仍維持英文的：四個分頁左上角的標題（`Where Is My Day?`、月曆的月份如 `November 2026`、`Stats`、`Settings`），以及日記和搜尋結果的月份標題。',
    '',
    '## 日期格式',
    '',
    '| 用途 | English | 中文 |',
    '|---|---|---|',
  ];
  const [en, zh] = LANGS.map(dateTexts);
  const sample = '2026-11-27';
  for (const [use, fn] of [
    ['月份（統計頁的期間）', 'month'],
    ['星期（日記卡片的日號旁）', 'weekday'],
    ['完整日期（檢視頁、月曆選的那天、垃圾桶）', 'fullDate'],
    ['短日期（提示訊息裡）', 'shortDate'],
  ] as const) {
    lines.push(`| ${use} | ${en[fn](sample)} | ${zh[fn](sample)} |`);
  }
  lines.push(`| 月曆星期列 | ${en.weekdayHeads.join(' ')} | ${zh.weekdayHeads.join(' ')} |`);
  const [enCtx, zhCtx] = LANGS.map(ctx);
  lines.push(`| 時間 | ${enCtx.time} | ${zhCtx.time} |`);
  lines.push(`| 日期與時間（備份清單） | ${enCtx.dateTime} | ${zhCtx.dateTime} |`);

  for (const [title, section] of SECTIONS) {
    lines.push('', `## ${title}`, '', '| 鍵 | English | 中文 |', '|---|---|---|');
    for (const [key, pair] of Object.entries(section)) {
      for (const r of rows(key, pair))
        lines.push(`| \`${r[0]}\` | ${cell(r[1])} | ${cell(r[2])} |`);
    }
  }
  return `${lines.join('\n')}\n`;
}

describe('strings', () => {
  it('has each text once, in both languages', () => {
    const keys = SECTIONS.flatMap(([, section]) => Object.keys(section));
    expect(new Set(keys).size).toBe(keys.length);
    for (const [, section] of SECTIONS) {
      for (const [key, pair] of Object.entries(section) as [
        string,
        { en: unknown; zh: unknown },
      ][]) {
        expect(typeof pair.zh, key).toBe(typeof pair.en);
        if (typeof pair.en === 'function') expect(SAMPLES[key], `samples for ${key}`).toBeDefined();
        if (typeof pair.en === 'object')
          expect(Object.keys(pair.zh as object), key).toEqual(Object.keys(pair.en as object));
      }
    }
  });

  it('keeps docs/strings.md up to date', () => {
    const fresh = table();
    if (process.env.UPDATE_STRINGS) writeFileSync(TABLE, fresh);
    // out of date: run `npm run strings`
    expect(readFileSync(TABLE, 'utf8')).toBe(fresh);
  });

  it('keeps the list of characters for the interface font up to date', () => {
    const fresh = uiChars();
    if (process.env.UPDATE_STRINGS) writeFileSync(UI_CHARS, fresh);
    // out of date: run `npm run strings`, then `npm run ui-font`
    expect(readFileSync(UI_CHARS, 'utf8')).toBe(fresh);
  });

  it('has every Chinese interface character in the interface font', () => {
    const inFont = new Set(readFileSync(FONT_CHARS, 'utf8').trim());
    const cjk = [...uiChars().trim()].filter((ch) => /\p{Script=Han}/u.test(ch));
    // missing ones: run `npm run ui-font`
    expect(cjk.filter((ch) => !inFont.has(ch))).toEqual([]);
  });
});
