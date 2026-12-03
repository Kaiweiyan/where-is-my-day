// Swipe between the tabs with a finger (spec: 版面 → 分頁左右滑動). While dragging, the pages on
// either side are shown as previews next to the current one; everything moves by setting
// transforms on the DOM directly, so a drag doesn't re-render.

import { useLayoutEffect, useRef, useState, type TouchEvent } from 'react';
import { scrollPreviewTo, TIMELINE_ANCHOR } from './scrollAnchor';
import { decideSwipe, EDGE_PX, lockAxis, resist, SLIDE_MS } from './swipe';

/** Touches starting in here are left alone: they belong to something else. */
const NOT_OURS = '[data-own-swipe], input, textarea, select, .scrim, .viewer';

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Where the previews sit: the area right of the sidebar, or the whole width on phones. */
export interface PeekArea {
  left: number;
  width: number;
}

interface Drag {
  x: number;
  y: number;
  t: number;
  dx: number;
  lock: 'h' | 'v' | null;
}

/**
 * `paths` are the tabs in order and `index` the one shown; `go` is called with the path to
 * switch to once a swipe should change the tab. When `index` then changes, everything is put
 * back in place without animation, showing the new page where its preview was.
 */
export function useTabSwipe(paths: readonly string[], index: number, go: (path: string) => void) {
  const layout = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const prev = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState<PeekArea | null>(null);
  const drag = useRef<Drag | null>(null);
  const busy = useRef(false);
  const aligned = useRef(false);
  const frozen = useRef<HTMLElement[]>([]);

  const hasPrev = index > 0;
  const hasNext = index >= 0 && index < paths.length - 1;
  const width = () => peek?.width || layout.current?.clientWidth || window.innerWidth;

  const place = (dx: number, animate: boolean) => {
    const w = width();
    const transition = animate ? `transform ${SLIDE_MS}ms ease-out` : 'none';
    for (const [el, offset] of [
      [main.current, 0],
      [prev.current, -w],
      [next.current, w],
    ] as const) {
      if (!el) continue;
      el.style.transition = transition;
      el.style.transform = `translateX(${dx + offset}px)`;
    }
  };

  // A transform on <main> makes position: fixed children (the + button) follow <main> instead of
  // the screen, so pin them where they are for the length of the drag.
  const freezeFixed = () => {
    const box = main.current?.getBoundingClientRect();
    if (!box) return;
    for (const el of main.current!.querySelectorAll<HTMLElement>('.fab')) {
      const r = el.getBoundingClientRect();
      Object.assign(el.style, {
        position: 'absolute',
        top: `${r.top - box.top}px`,
        left: `${r.left - box.left}px`,
        right: 'auto',
        bottom: 'auto',
      });
      frozen.current.push(el);
    }
  };

  /** Puts the page back in place, without touching React state (safe inside an effect). */
  const restore = () => {
    for (const el of frozen.current) el.removeAttribute('style');
    frozen.current = [];
    if (main.current) {
      main.current.style.transition = '';
      main.current.style.transform = '';
    }
    busy.current = false;
    drag.current = null;
  };

  const reset = () => {
    restore();
    setPeek(null);
  };

  /** Switches tab; the previews go in the same render as the page changes. */
  const switchTo = (to: string) => {
    setPeek(null);
    go(to);
  };

  // the new tab is on screen: put the page back in place, showing it where its preview was
  useLayoutEffect(restore, [index]);

  // previews just mounted: put them beside the page, where the drag has got to
  useLayoutEffect(() => {
    if (peek && !busy.current) place(drag.current?.dx ?? 0, false);
  });

  /** Shows a Journal preview at the spot the journal remembers; retried until its cards load. */
  const alignJournal = () => {
    if (aligned.current) return;
    const side = paths[index - 1] === '/' ? prev : paths[index + 1] === '/' ? next : null;
    if (!side)
      aligned.current = true; // no Journal beside this tab
    else if (side.current?.firstElementChild)
      aligned.current = scrollPreviewTo(
        TIMELINE_ANCHOR,
        side.current.firstElementChild as HTMLElement,
      );
  };

  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0];
    const target = e.target as Element;
    drag.current =
      busy.current ||
      index < 0 ||
      e.touches.length !== 1 ||
      p.clientX < EDGE_PX ||
      p.clientX > window.innerWidth - EDGE_PX ||
      target.closest?.(NOT_OURS)
        ? null
        : { x: p.clientX, y: p.clientY, t: Date.now(), dx: 0, lock: null };
  };

  const onTouchMove = (e: TouchEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = e.touches[0];
    const dx = p.clientX - d.x;
    if (!d.lock) {
      d.lock = lockAxis(dx, p.clientY - d.y);
      if (d.lock === 'h') {
        const pad = layout.current
          ? parseFloat(getComputedStyle(layout.current).paddingLeft) || 0
          : 0;
        aligned.current = false;
        freezeFixed();
        setPeek({ left: pad, width: (layout.current?.clientWidth || window.innerWidth) - pad });
      }
    }
    if (d.lock !== 'h') return;
    d.dx = resist(dx, hasPrev, hasNext);
    place(d.dx, false);
    alignJournal();
  };

  const settle = (dir: 'next' | 'prev' | null) => {
    const animate = !prefersReducedMotion();
    const to = dir && paths[index + (dir === 'next' ? 1 : -1)];
    if (!to) {
      if (!animate) return reset();
      busy.current = true;
      place(0, true);
      setTimeout(reset, SLIDE_MS);
      return;
    }
    if (!animate) return switchTo(to);
    busy.current = true;
    place(dir === 'next' ? -width() : width(), true);
    setTimeout(() => switchTo(to), SLIDE_MS);
  };

  const onTouchEnd = (e: TouchEvent) => {
    const d = drag.current;
    if (!d || busy.current) return;
    drag.current = null;
    const dx = e.changedTouches[0].clientX - d.x;
    if (d.lock !== 'h') return; // a scroll or a tap, not ours
    settle(decideSwipe(dx, width(), Date.now() - d.t));
  };

  const onTouchCancel = () => {
    if (!drag.current?.lock || busy.current) return;
    drag.current = null;
    settle(null);
  };

  return {
    layout,
    main,
    prev,
    next,
    peek,
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel },
  };
}
