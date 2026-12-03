// Swipe between the tabs with a finger (spec: 版面 → 分頁左右滑動). Every tab stays mounted in
// its own pane; while dragging, the panes on either side are shown next to the current one.
// Everything is moved by setting styles on the DOM directly, so a drag doesn't re-render.

import { useLayoutEffect, useMemo, useRef, type TouchEvent } from 'react';
import { scrollPreviewTo, TIMELINE_ANCHOR } from './scrollAnchor';
import { decideSwipe, EDGE_PX, lockAxis, resist, SLIDE_MS } from './swipe';

/** Touches starting in here are left alone: they belong to something else. */
const NOT_OURS = '[data-own-swipe], input, textarea, select, .scrim, .viewer';

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

interface Drag {
  x: number;
  y: number;
  t: number;
  dx: number;
  lock: 'h' | 'v' | null;
}

/**
 * `paths` are the tabs in order and `index` the one shown; `go` is called with the path to
 * switch to once a swipe should change the tab. Each tab's pane registers itself with
 * `paneRefs[i]`. When `index` then changes, the styles set while dragging are cleared, which
 * leaves the new tab exactly where it was slid to.
 */
export function useTabSwipe(paths: readonly string[], index: number, go: (path: string) => void) {
  const layout = useRef<HTMLDivElement>(null);
  const panes = useRef<(HTMLElement | null)[]>([]);
  const drag = useRef<Drag | null>(null);
  const busy = useRef(false);
  const aligned = useRef(false);
  const width = useRef(0);
  const frozen = useRef<HTMLElement[]>([]);

  const hasPrev = index > 0;
  const hasNext = index >= 0 && index < paths.length - 1;
  const pane = (i: number) => panes.current[i] ?? null;

  const place = (dx: number, animate: boolean) => {
    const w = width.current;
    const transition = animate ? `transform ${SLIDE_MS}ms ease-out` : 'none';
    for (const [el, offset] of [
      [pane(index), 0],
      [pane(index - 1), -w],
      [pane(index + 1), w],
    ] as const) {
      if (!el) continue;
      el.style.transition = transition;
      el.style.transform = `translateX(${dx + offset}px)`;
    }
  };

  // A transform on the current pane makes position: fixed children (the + button) follow the
  // pane instead of the screen, so pin them where they are for the length of the drag.
  const freezeFixed = (el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    for (const fab of el.querySelectorAll<HTMLElement>('.fab')) {
      const r = fab.getBoundingClientRect();
      Object.assign(fab.style, {
        position: 'absolute',
        top: `${r.top - box.top}px`,
        left: `${r.left - box.left}px`,
        right: 'auto',
        bottom: 'auto',
      });
      frozen.current.push(fab);
    }
  };

  /** Shows the neighbouring panes beside the current one, in the area right of any sidebar. */
  const peek = () => {
    const box = layout.current;
    const pad = box ? parseFloat(getComputedStyle(box).paddingLeft) || 0 : 0;
    width.current = (box?.clientWidth || window.innerWidth) - pad;
    for (const el of [pane(index - 1), pane(index + 1)]) {
      if (!el) continue;
      el.dataset.peek = '';
      el.style.left = `${pad}px`;
      el.style.width = `${width.current}px`;
    }
  };

  /** Clears everything a drag set, leaving each pane to its class. */
  const restore = () => {
    for (const el of frozen.current) el.removeAttribute('style');
    frozen.current = [];
    for (const el of panes.current) {
      if (!el) continue;
      delete el.dataset.peek;
      el.removeAttribute('style');
    }
    busy.current = false;
    drag.current = null;
  };

  // the new tab is on screen (or the tabs were just mounted)
  useLayoutEffect(restore, [index]);

  /** Shows a Journal pane at the spot the journal remembers; retried until its cards load. */
  const alignJournal = () => {
    if (aligned.current) return;
    const i = paths[index - 1] === '/' ? index - 1 : paths[index + 1] === '/' ? index + 1 : -1;
    const scroller = pane(i)?.firstElementChild as HTMLElement | null | undefined;
    if (i < 0)
      aligned.current = true; // no Journal beside this tab
    else if (scroller) aligned.current = scrollPreviewTo(TIMELINE_ANCHOR, scroller);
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
        aligned.current = false;
        const current = pane(index);
        if (current) freezeFixed(current);
        peek();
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
      if (!animate) return restore();
      busy.current = true;
      place(0, true);
      setTimeout(restore, SLIDE_MS);
      return;
    }
    if (!animate) return go(to);
    busy.current = true;
    place(dir === 'next' ? -width.current : width.current, true);
    setTimeout(() => go(to), SLIDE_MS);
  };

  const onTouchEnd = (e: TouchEvent) => {
    const d = drag.current;
    if (!d || busy.current) return;
    drag.current = null;
    const dx = e.changedTouches[0].clientX - d.x;
    if (d.lock !== 'h') return; // a scroll or a tap, not ours
    settle(decideSwipe(dx, width.current, Date.now() - d.t));
  };

  const onTouchCancel = () => {
    if (!drag.current?.lock || busy.current) return;
    drag.current = null;
    settle(null);
  };

  /** Ref callbacks for each tab's pane; the same functions every render. */
  const paneRefs = useMemo(
    () =>
      paths.map((_, i) => (el: HTMLElement | null) => {
        panes.current[i] = el;
      }),
    [paths],
  );

  return { layout, paneRefs, handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } };
}
