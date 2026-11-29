// Editor drafts in localStorage, so a half-written entry survives a reload or a killed tab.
// Photos are not part of a draft (too large for localStorage).
// Storage can be unavailable (private mode, blocked site data), so every access is guarded.

import type { Mood } from '../data/db';
import { isMood } from '../data/moods';

export interface Draft {
  date: string;
  title: string;
  content: string;
  mood?: Mood;
  tags?: string[];
}

export const draftKey = (entryId?: string) => (entryId ? `draft:${entryId}` : 'draft:new');

export function loadDraft(key: string): Draft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if (typeof d.date !== 'string' || typeof d.title !== 'string' || typeof d.content !== 'string')
      return null;
    return {
      date: d.date,
      title: d.title,
      content: d.content,
      mood: isMood(d.mood) ? d.mood : undefined,
      tags: Array.isArray(d.tags) ? d.tags.filter((x) => typeof x === 'string') : [],
    };
  } catch {
    return null;
  }
}

export function saveDraft(key: string, draft: Draft): void {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // ignore: drafts are best effort
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
