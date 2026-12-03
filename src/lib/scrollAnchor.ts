// Keep the timeline where the reader left it (spec: 時間軸 → 捲動位置).
// The position is remembered as "this card, this far from the top of the screen", so it survives
// entries changing height or photos loading late; plain scrollY is only a fallback.

import { createContext, useContext, useLayoutEffect } from 'react';
import { useLocation } from 'react-router';

interface Saved {
  id: string | null;
  offset: number;
  scrollY: number;
}

export interface CardBox {
  id: string;
  top: number;
  bottom: number;
}

/** The first card still (partly) on screen, and how far its top is from the top of the screen. */
export function pickAnchor(cards: CardBox[]): { id: string; offset: number } | null {
  const card = cards.find((c) => c.bottom > 0);
  return card ? { id: card.id, offset: card.top } : null;
}

/** The key the timeline remembers its position under. */
export const TIMELINE_ANCHOR = 'timeline';

/**
 * True inside a page shown only as a preview while swiping between tabs: such a page must not
 * scroll the window or overwrite the remembered position.
 */
export const TabPreviewContext = createContext(false);

const saved = new Map<string, Saved>();
const SETTLE_MS = 2000;
const CARD = '[data-entry-id]';

function readCards(): CardBox[] {
  return Array.from(document.querySelectorAll<HTMLElement>(CARD), (el) => {
    const r = el.getBoundingClientRect();
    return { id: el.dataset.entryId!, top: r.top, bottom: r.bottom };
  });
}

/**
 * Remembers the scroll position of the page under `key` while it is shown, and restores it the
 * next time it is shown, once `ready` (its content is on screen).
 */
export function useScrollAnchor(key: string, ready: boolean): void {
  const preview = useContext(TabPreviewContext);
  useLayoutEffect(() => {
    if (!ready || preview) return;
    let settling = false;
    let frame = 0;

    const record = () => {
      if (settling) return;
      const cards = readCards();
      // page already gone or hidden (another tab shown), or nothing to anchor to
      if (cards.every((c) => c.bottom === c.top)) return;
      const anchor = pickAnchor(cards);
      saved.set(key, {
        id: anchor?.id ?? null,
        offset: anchor?.offset ?? 0,
        scrollY: window.scrollY,
      });
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(record);
    };

    const target = saved.get(key);
    const apply = () => {
      if (!target) return;
      const el = target.id
        ? document.querySelector<HTMLElement>(`[data-entry-id="${target.id}"]`) // ids are UUIDs
        : null;
      const y = el
        ? window.scrollY + el.getBoundingClientRect().top - target.offset
        : target.scrollY;
      window.scrollTo(0, Math.max(0, y));
    };

    // Re-aim while content above grows (photos loading), until the reader takes over.
    let observer: ResizeObserver | undefined;
    let timer = 0;
    const stopSettling = () => {
      settling = false;
      observer?.disconnect();
      clearTimeout(timer);
      for (const type of USER_INPUT) window.removeEventListener(type, stopSettling);
    };
    const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    if (target) {
      settling = true;
      apply();
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(apply);
        observer.observe(document.body);
      }
      timer = window.setTimeout(stopSettling, SETTLE_MS);
      for (const type of USER_INPUT) window.addEventListener(type, stopSettling, { passive: true });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      record();
      stopSettling();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [key, ready, preview]);
}

/**
 * Scrolls `box`, a preview of the page saved under `key`, to the remembered spot. Returns false
 * while the page's cards haven't loaded yet, so the caller can try again.
 */
export function scrollPreviewTo(key: string, box: HTMLElement): boolean {
  const target = saved.get(key);
  if (!target) return true;
  if (!box.querySelector(CARD)) return false;
  const el = target.id
    ? box.querySelector<HTMLElement>(`[data-entry-id="${target.id}"]`) // ids are UUIDs
    : null;
  box.scrollTop = el
    ? box.scrollTop +
      el.getBoundingClientRect().top -
      box.getBoundingClientRect().top -
      target.offset
    : target.scrollY;
  return true;
}

/**
 * Every other page opens at the top: without this a page would inherit the scroll position of
 * the long timeline it was opened from. The timeline itself is left to useScrollAnchor.
 */
export function useScrollToTop(): void {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (pathname !== '/') window.scrollTo(0, 0);
  }, [pathname]);
}
