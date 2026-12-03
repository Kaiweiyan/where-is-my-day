// Tag rules (spec: 標籤).

import { db, type Entry } from './db';

export const TAG_MAX_LENGTH = 20;
export const TAGS_MAX = 10;
/** Typing any of these ends a tag: half-width comma, full-width comma, ideographic comma. */
export const TAG_SEPARATORS = /[,，、]/;

export const tagKey = (tag: string) => tag.toLocaleLowerCase();

/** '#  Travel ' → 'Travel' (no leading #, trimmed, at most TAG_MAX_LENGTH characters). */
export const cleanTag = (raw: string) =>
  raw.trim().replace(/^#+/, '').trim().slice(0, TAG_MAX_LENGTH).trim();

/** Cleans, drops empties and case-insensitive duplicates, keeps at most TAGS_MAX. */
export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const tag = cleanTag(raw);
    if (!tag || seen.has(tagKey(tag))) continue;
    seen.add(tagKey(tag));
    out.push(tag);
  }
  return out.slice(0, TAGS_MAX);
}

/** How many of the given entries use each tag, most used first, one spelling per tag. */
export function countTags(entries: Entry[]): { tag: string; count: number }[] {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const e of entries) {
    for (const tag of e.tags ?? []) {
      const found = counts.get(tagKey(tag));
      if (found) found.count++;
      else counts.set(tagKey(tag), { tag, count: 1 });
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Every tag used by the given entries, most used first, one spelling per tag. */
export const collectTags = (entries: Entry[]): string[] => countTags(entries).map((c) => c.tag);

/** Tags used by entries outside the trash. */
export async function listTags(): Promise<string[]> {
  return collectTags(await db.entries.filter((e) => !e.deletedAt).toArray());
}
